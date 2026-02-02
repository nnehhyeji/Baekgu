import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { Client } from '@stomp/stompjs';
import { WS_BASE_URL } from '../constants/apiUrls';
import useAuthStore from '../store/useAuthStore';
import { getChatRooms, getChatMessages, leaveChatRoom } from '../api/chatApi';
import ChatRoomList from '../components/features/chat/ChatRoomList';
import ChatWindow from '../components/features/chat/ChatWindow';
import { toast } from 'react-toastify';

const ChatPage = () => {
    const { token, user } = useAuthStore();
    const location = useLocation();
    // 사용자 ID 처리: 백엔드 UserInfoResponseDto 구조에 따라 userId 또는 id 필드 사용
    // 명세상 메시지 수신 시 senderId와 비교하기 위해 사용됨
    const currentUserId = user?.userId || user?.id;

    // 상태 관리
    const [rooms, setRooms] = useState([]);
    const [activeRoomId, setActiveRoomId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [connected, setConnected] = useState(false);

    // Stomp Client & Subscriptions
    const clientRef = useRef(null);
    const subscriptions = useRef({});

    // 1. 방 목록 로드 (마운트 시)


    const loadRooms = useCallback(async () => {
        try {
            const res = await getChatRooms();
            console.log("Chat Rooms API Response:", res);

            // Res structure might be { data: { chatRoomRequestDtos: [] } } or just { chatRoomRequestDtos: [] }
            // API function returns response.data, so we expect { chatRoomRequestDtos: ... }
            const data = res.data || res;

            let roomList = [];
            if (data.chatRoomRequestDtos && Array.isArray(data.chatRoomRequestDtos)) {
                roomList = data.chatRoomRequestDtos;
            } else if (data.chatRoomResponseDtos && Array.isArray(data.chatRoomResponseDtos)) {
                roomList = data.chatRoomResponseDtos;
            } else if (Array.isArray(data)) {
                roomList = data;
            }

            if (Array.isArray(roomList)) {
                // ID 정규화: chatRoomId가 없으면 id나 roomId를 찾아서 매핑
                const normalized = roomList.map(r => ({
                    ...r,
                    chatRoomId: r.chatRoomId || r.id || r.roomId
                }));
                setRooms(normalized);
            } else {
                console.warn("채팅방 목록 데이터 형식을 알 수 없습니다:", data);
            }
        } catch (error) {
            console.error("채팅방 목록 로드 실패", error);
        }
    }, []);

    // 2. 소켓 연결 함수 (토큰 의존성 추가)
    const connectSocket = useCallback(() => {
        if (!token) return;
        if (clientRef.current?.active) return;

        console.log("Connecting to WebSocket:", WS_BASE_URL);

        const client = new Client({
            brokerURL: WS_BASE_URL,
            connectHeaders: {
                Authorization: `Bearer ${token}`
            },
            onConnect: () => {
                setConnected(true);
                // 개인 채널 구독 (목록 업데이트 등)
                client.subscribe('/user/queue/chat-rooms', () => {
                    loadRooms();
                }, { id: 'sub-my-rooms' });
            },
            onStompError: (frame) => {
                console.error('Broker reported error: ' + frame.headers['message']);
                console.error('Additional details: ' + frame.body);
            },
            onWebSocketClose: () => {
                setConnected(false);
            }
        });

        client.activate();
        clientRef.current = client;
    }, [token, loadRooms]);

    const disconnectSocket = useCallback(() => {
        if (clientRef.current) {
            clientRef.current.deactivate();
            clientRef.current = null;
            setConnected(false);
        }
    }, []);



    // 2. 채팅방 선택
    const handleSelectRoom = async (roomOrId) => {
        let roomId = roomOrId;
        // 객체로 넘어온 경우 ID 추출
        if (typeof roomOrId === 'object' && roomOrId !== null) {
            roomId = roomOrId.chatRoomId || roomOrId.id || roomOrId.roomId;
        }

        if (!roomId) {
            console.error("Invalid Room ID:", roomOrId);
            return;
        }

        if (activeRoomId === roomId) return;

        // 이전 방 구독 해제
        unsubscribeRoom(activeRoomId);

        setActiveRoomId(roomId);
        setMessages([]); // 메시지창 비우기

        // 히스토리 가져오기
        try {
            const res = await getChatMessages(roomId);
            if (res && res.data && res.data.chatMessageResponseDtos) {
                // API 응답 예시: 최신순(내림차순) -> 역순 정렬하여 시간순(오름차순)으로 변경
                const history = [...res.data.chatMessageResponseDtos].reverse();
                setMessages(history);
            }
        } catch (error) {
            console.error("메시지 로드 실패", error);
            // 권한 없음 등의 에러 처리 가능
        }

        // 새 방 구독 (즉시 실행 보장)
        if (connected) {
            subscribeRoom(roomId);
        }

        // 읽음 처리 전송
        sendRead(roomId);
    };

    // 방 구독 로직
    const subscribeRoom = (roomId) => {
        if (!clientRef.current?.active || !roomId) return;

        // 중복 구독 방지
        unsubscribeRoom(roomId);

        const subId = `sub-room-${roomId}`;
        const sub = clientRef.current.subscribe(`/topic/chat/room/${roomId}`, (message) => {
            const payload = JSON.parse(message.body);
            // 실시간 메시지 수신: 메시지 리스트 끝에 추가
            setMessages(prev => [...prev, payload]);

            // 만약 메시지가 오면 읽음 처리? (옵션)
            // sendRead(roomId); 
        }, { id: subId });

        subscriptions.current[roomId] = sub;
    };

    const unsubscribeRoom = (roomId) => {
        if (!roomId) return;
        if (subscriptions.current[roomId]) {
            subscriptions.current[roomId].unsubscribe();
            delete subscriptions.current[roomId];
        }
    };

    // 3. 메시지 전송
    const handleSendMessage = (content) => {
        if (!activeRoomId || !clientRef.current?.active) return;

        const payload = {
            chatRoomId: activeRoomId,
            content: content
        };

        clientRef.current.publish({
            destination: '/app/chat/message',
            body: JSON.stringify(payload),
            headers: { Authorization: `Bearer ${token}` }
        });
    };

    // 4. 읽음 처리
    const sendRead = (roomId) => {
        if (!clientRef.current?.active || !roomId) return;

        const payload = {
            chatRoomId: roomId,
            readAt: new Date().toISOString() // 포맷 중요. 백엔드가 ISO 파싱 가능한지 확인 (일반적으로 가능)
        };

        clientRef.current.publish({
            destination: '/app/chat/read',
            body: JSON.stringify(payload),
            headers: { Authorization: `Bearer ${token}` }
        });
    };

    // 5. 방 나가기
    const handleLeaveRoom = async (roomId) => {
        if (window.confirm("채팅방을 나가시겠습니까?")) {
            // 1. UI 먼저 업데이트 (Optimistic Update)
            unsubscribeRoom(roomId);
            setRooms(prev => prev.filter(r => r.chatRoomId !== roomId));

            if (activeRoomId === roomId) {
                setActiveRoomId(null);
                setMessages([]);
            }

            try {
                // 2. API 호출
                await leaveChatRoom(roomId);
                toast.success("채팅방에서 나갔습니다.");
            } catch (error) {
                console.error("나가기 API 에러:", error);

                // 500 에러라도 복구 로직 수행 (피드백 반영)
                toast.error("채팅방 나가기 처리에 실패하여 목록을 복구합니다.");
                loadRooms(); // 목록 복구 (롤백)
            }
        }
    };

    // 1. 방 목록 로드 (마운트 시)
    useEffect(() => {
        loadRooms();
    }, [loadRooms]);

    // 3. 소켓 연결 관리 (토큰 변경 시 재연결)
    useEffect(() => {
        if (token) {
            connectSocket();
        }
        return () => {
            disconnectSocket();
        };
    }, [connectSocket, disconnectSocket, token]);

    // 4. 소켓 재연결 시 구독 복구 (선택된 방이 있다면)
    useEffect(() => {
        if (connected && activeRoomId) {
            subscribeRoom(activeRoomId);
        }
    }, [connected, activeRoomId]);

    // 5. 공고에서 넘어온 경우 자동 방 선택
    useEffect(() => {
        const targetJobId = location.state?.targetJobId;
        if (targetJobId && rooms.length > 0) {
            // 명세서 기준 필드명: jobPostingId
            const targetRoom = rooms.find(r => r.jobPostingDto?.jobPostingId === targetJobId);
            if (targetRoom && targetRoom.chatRoomId !== activeRoomId) {
                handleSelectRoom(targetRoom.chatRoomId);
            }
        }
    }, [rooms, location.state, activeRoomId]);

    // 현재 선택된 방 데이터 찾기
    const activeRoomData = rooms.find(r => r.chatRoomId === activeRoomId);

    return (
        <div className="flex flex-col h-screen bg-gray-50">
            <div className="flex-1 max-w-[1200px] w-full mx-auto my-8 bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden flex" style={{ height: 'calc(100vh - 120px)' }}>
                {/* 좌측 리스트 */}
                <ChatRoomList
                    rooms={rooms}
                    activeRoomId={activeRoomId}
                    onSelectRoom={handleSelectRoom}
                />

                {/* 우측 채팅창 */}
                <ChatWindow
                    activeRoom={activeRoomData}
                    messages={messages}
                    currentUserId={currentUserId}
                    onSendMessage={handleSendMessage}
                    onLeaveRoom={handleLeaveRoom}
                />
            </div>
        </div>
    );
};

export default ChatPage;
