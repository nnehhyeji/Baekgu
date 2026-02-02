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

    // 사용자 ID 처리: 다양한 소스에서 ID 추출 (피드백 반영: 안전한 ID 확보)
    const getCurrentUserId = () => {
        // [사용자 피드백 반영] currentUserId 로직 강화
        // user?.userId || user?.id로 단순화하지 않고, localStorage 등 다양한 소스를 확인하여
        // 데이터 구조 변경이나 초기화 시점 문제에 대비합니다.

        // 1. Zustand store의 user 객체에서 추출 (우선순위 1)
        if (user) {
            // 백엔드 응답 형태에 따라 userId, id, user_id 등 다양한 필드 확인
            const id = user.userId || user.id || user.user_id;
            if (id) return id;
        }

        // 2. localStorage에서 직접 읽기 (Fallback: 새로고침 직후 등 store 초기화 전 대비)
        try {
            const storedUser = localStorage.getItem('user');
            if (storedUser) {
                const parsedUser = JSON.parse(storedUser);
                // 여기서도 동일하게 여러 필드 확인
                return parsedUser.userId || parsedUser.id || parsedUser.user_id;
            }
        } catch (e) {
            console.error('[Chat] localStorage 읽기 실패:', e);
        }

        return null;
    };

    const currentUserId = getCurrentUserId();

    // 디버깅: currentUserId 확인
    useEffect(() => {
        console.log('=== [Chat] User Info Debug ===');
        console.log('[Chat] Current User 전체:', user);
        console.log('[Chat] user.userId:', user?.userId);
        console.log('[Chat] user.id:', user?.id);
        console.log('[Chat] user.user_id:', user?.user_id);
        console.log('[Chat] Computed currentUserId:', currentUserId);
        if (!currentUserId) {
            console.warn('[Chat] ⚠️ currentUserId가 null입니다! 메시지 방향이 잘못 표시될 수 있습니다.');
            console.log('[Chat] localStorage user:', localStorage.getItem('user'));
        }
        console.log('==============================');
    }, [user, currentUserId]);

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

        // 새 방 구독은 useEffect([connected, activeRoomId])에서 처리됨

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

            console.log('[Chat] 메시지 수신:', payload);

            // ✅ 핵심: 자신이 보낸 메시지는 무시 (이미 Optimistic update로 표시했음)
            if (String(payload.senderId) === String(currentUserId)) {
                console.log('[Chat] 내가 보낸 메시지는 무시 (이미 표시됨)');

                // 임시 메시지를 실제 메시지로 업데이트 (chatMessageId 반영)
                setMessages(prev => {
                    const tempMsgIndex = prev.findIndex(msg => {
                        if (!msg.isTemp) return false;
                        if (msg.content !== payload.content) return false;
                        const now = new Date(payload.createdAt).getTime();
                        const msgTime = new Date(msg.createdAt).getTime();
                        return Math.abs(now - msgTime) < 5000; // 5초 이내
                    });

                    if (tempMsgIndex !== -1) {
                        console.log('[Chat] 임시 메시지 → 실제 메시지 업데이트');
                        const newMessages = [...prev];
                        newMessages[tempMsgIndex] = { ...payload, isTemp: false };
                        return newMessages;
                    }

                    return prev; // 임시 메시지가 없으면 그대로 (이미 표시됨)
                });

                return; // 더 이상 처리하지 않음
            }

            // 상대방이 보낸 메시지만 추가
            setMessages(prev => {
                // 중복 체크
                if (payload.chatMessageId) {
                    const exists = prev.some(msg => msg.chatMessageId === payload.chatMessageId);
                    if (exists) {
                        console.log('[Chat] 중복 메시지 무시:', payload.chatMessageId);
                        return prev;
                    }
                }

                console.log('[Chat] 상대방 메시지 추가 (왼쪽)');
                return [...prev, payload];
            });

            // 메시지 수신 시 방 목록 새로고침 (마지막 메시지 업데이트)
            loadRooms();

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

        // [사용자 피드백 반영] 옵티미스틱 UI(Optimistic UI) 업데이트 로직
        // 서버 응답을 기다리지 않고 즉시 화면에 메시지를 표시하여 사용자 경험(UX) 향상
        const tempId = `temp-${Date.now()}-${Math.random()}`;
        const tempMessage = {
            chatMessageId: tempId,
            chatRoomId: activeRoomId,
            content: content,
            senderId: currentUserId, // 현재 사용자 ID 사용
            senderNickname: user?.nickname || '나', // 닉네임이 없으면 기본값
            senderProfileImageUrl: user?.profileImageUrl, // 내 프로필 이미지 (있다면)
            createdAt: new Date().toISOString(),
            isTemp: true // 임시 메시지 플래그 (이후 실제 메시지로 교체됨)
        };

        console.log('[Chat] Optimistic Update: 임시 메시지 추가', tempMessage);

        // 화면 즉시 갱신
        setMessages(prev => [...prev, tempMessage]);

        // 서버로 실제 메시지 전송
        const payload = {
            chatRoomId: activeRoomId,
            content: content
        };

        clientRef.current.publish({
            destination: '/app/chat/message',
            body: JSON.stringify(payload),
            headers: { Authorization: `Bearer ${token}` }
        });

        console.log('[Chat] 서버로 메시지 전송됨:', payload);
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
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token]);

    // 4. 소켓 재연결 시 구독 복구 (선택된 방이 있다면)
    useEffect(() => {
        if (connected && activeRoomId) {
            subscribeRoom(activeRoomId);
        }
    }, [connected, activeRoomId]);

    // 5. 공고에서 넘어온 경우 자동 방 선택 (한 번만 실행)
    const autoSelectedRef = useRef(false);
    useEffect(() => {
        const targetJobId = location.state?.targetJobId;
        if (targetJobId && rooms.length > 0 && !autoSelectedRef.current) {
            // 명세서 기준 필드명: jobPostingId
            const targetRoom = rooms.find(r => r.jobPostingDto?.jobPostingId === targetJobId);
            if (targetRoom) {
                autoSelectedRef.current = true; // 자동 선택 완료 표시
                handleSelectRoom(targetRoom.chatRoomId);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [rooms, location.state?.targetJobId]);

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
