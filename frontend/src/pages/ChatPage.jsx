import React, { useState, useEffect, useRef } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { WS_BASE_URL } from '../constants/apiUrls';
import useAuthStore from '../store/useAuthStore';
import { getChatRooms, getChatMessages, leaveChatRoom } from '../api/chatApi';
import ChatRoomList from '../components/features/chat/ChatRoomList';
import ChatWindow from '../components/features/chat/ChatWindow';
import { toast } from 'react-toastify';

const ChatPage = () => {
    const { token, user } = useAuthStore();
    // user 객체가 없거나 구조가 다를 수 있으니 안전하게 참조. 
    // 보통 user.id 또는 user.userId 등을 사용. 확인 필요하지만 일단 user?.userId로 가정하거나 null/undefined 체크
    const currentUserId = user?.userId || user?.id;

    // 상태 관리
    const [rooms, setRooms] = useState([]);
    const [activeRoomId, setActiveRoomId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [connected, setConnected] = useState(false);

    // Stomp Client & Subscriptions
    const clientRef = useRef(null);
    const subscriptions = useRef({}); // { [roomId]: StompSubscriptionObject }

    // 1. 초기화: 목록 로드 및 소켓 연결
    useEffect(() => {
        loadRooms();
        connectSocket();

        return () => {
            disconnectSocket();
        };
    }, []);

    // 소켓 재연결 시 구독 복구 (선택된 방이 있다면)
    useEffect(() => {
        if (connected && activeRoomId) {
            subscribeRoom(activeRoomId);
        }
    }, [connected, activeRoomId]);

    const loadRooms = async () => {
        try {
            const res = await getChatRooms();
            console.log("Chat Rooms API Response:", res); // 디버깅용 로그

            // 명세에 따른 구조: res.data.chatRoomRequestDtos
            if (res && res.data && Array.isArray(res.data.chatRoomRequestDtos)) {
                setRooms(res.data.chatRoomRequestDtos);
            } else if (res && res.data && Array.isArray(res.data)) {
                // 혹시 구조가 다를 경우 대비 (data 자체가 배열)
                setRooms(res.data);
            }
        } catch (error) {
            console.error("채팅방 목록 로드 실패", error);
        }
    };

    const connectSocket = () => {
        if (clientRef.current?.active) return;

        console.log("Connecting to WebSocket:", WS_BASE_URL);

        const client = new Client({
            // SockJS 팩토리 사용
            webSocketFactory: () => new SockJS(WS_BASE_URL),
            connectHeaders: {
                Authorization: `Bearer ${token}`
            },
            // 디버그 로그 (개발 중에만 켜기)
            // debug: (str) => console.log('[STOMP] ' + str),

            onConnect: () => {
                setConnected(true);
                // 개인 채널 구독 (목록 업데이트 등 전역 알림)
                client.subscribe('/user/queue/chat-rooms', (message) => {
                    // 알림 오면 목록 새로고침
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
    };

    const disconnectSocket = () => {
        if (clientRef.current) {
            clientRef.current.deactivate();
            clientRef.current = null;
            setConnected(false);
        }
    };

    // 2. 채팅방 선택
    const handleSelectRoom = async (roomId) => {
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

        // 새 방 구독 (useEffect 의존성으로 처리되기도 하지만 즉시 실행 보장 위해)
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
            try {
                await leaveChatRoom(roomId);
                // 목록 갱신
                setRooms(prev => prev.filter(r => r.chatRoomId !== roomId));
                unsubscribeRoom(roomId);

                if (activeRoomId === roomId) {
                    setActiveRoomId(null);
                    setMessages([]);
                }
                toast.success("채팅방에서 나갔습니다.");
            } catch (error) {
                console.error(error);
                toast.error("채팅방 나가기 실패");
            }
        }
    };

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
