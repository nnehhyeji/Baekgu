
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Client } from '@stomp/stompjs';
import { WS_BASE_URL } from '../constants/apiUrls';
import useAuthStore from '../store/useAuthStore';
import { getChatRooms, getChatMessages, leaveChatRoom } from '../api/chatApi';
import ChatRoomList from '../components/features/chat/ChatRoomList';
import ChatWindow from '../components/features/chat/ChatWindow';
import { toast } from 'react-toastify';
import { HEARTBEAT_INTERVAL } from '../constants/chatConstants';
import { useWebSocket } from '../hooks/useWebSocket';

const ChatPage = () => {
    const { token, user } = useAuthStore();
    const location = useLocation();
    const navigate = useNavigate();

    // 사용자 ID 처리
    const getCurrentUserId = () => {
        if (user) {
            const id = user.userId || user.id || user.user_id;
            if (id) return id;
        }
        try {
            const storedUser = localStorage.getItem('user');
            if (storedUser) {
                const parsedUser = JSON.parse(storedUser);
                return parsedUser.userId || parsedUser.id || parsedUser.user_id;
            }
        } catch (e) {
            console.error('[Chat] localStorage 읽기 실패:', e);
        }
        return null;
    };

    const currentUserId = getCurrentUserId();

    // 디버깅
    useEffect(() => {
        if (!currentUserId) {
            console.warn('[Chat] ⚠️ currentUserId가 null입니다!');
        }
    }, [user, currentUserId]);

    // [Standard] WebSocket Hook - MUST be before any useEffect using 'connected'
    const { connected, subscribe, unsubscribe, publish, disconnect } = useWebSocket();

    // 상태 관리
    const [rooms, setRooms] = useState([]);
    const [activeRoomId, setActiveRoomId] = useState(null);
    const [messages, setMessages] = useState([]);

    // activeRoomId 참조용 Ref
    const activeRoomRef = useRef(null);
    const subscriptions = useRef({});

    useEffect(() => {
        activeRoomRef.current = activeRoomId;
    }, [activeRoomId]);

    // [Fix] 재연결 시 stale ref 방지: 연결 끊기면 구독 캐시 초기화
    useEffect(() => {
        if (!connected) {
            subscriptions.current = {}; 
        }
    }, [connected]);

    // [헬퍼] API 응답 파싱
    const parseMessageResponse = (res) => {
        if (!res) return [];
        if (res.chatMessageResponseDtos) return res.chatMessageResponseDtos;
        if (res.data && res.data.chatMessageResponseDtos) return res.data.chatMessageResponseDtos;
        if (Array.isArray(res)) return res;
        if (res.data && Array.isArray(res.data)) return res.data;
        return [];
    };

    // 1. 방 목록 로드
    const loadRooms = useCallback(async () => {
        try {
            const res = await getChatRooms();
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
                const normalized = roomList.map(r => ({
                    ...r,
                    chatRoomId: r.chatRoomId || r.id || r.roomId
                }));
                setRooms(normalized);
            }
        } catch (error) {
            console.error("채팅방 목록 로드 실패", error);
        }
    }, []);

    // [Standard] 초기 연결 및 내 큐 구독
    useEffect(() => {
        if (!connected) return;

        // User Queue 구독 (내 채팅방 리스트 갱신용)
        const sub = subscribe('/user/queue/chat-rooms', (message) => {
            try {
                const payload = JSON.parse(message.body);
                setRooms(prevRooms => {
                    const targetId = Number(payload.chatRoomId);
                    const existingIndex = prevRooms.findIndex(r => Number(r.chatRoomId || r.id) === targetId);

                    if (existingIndex === -1) {
                        loadRooms();
                        return prevRooms;
                    }

                    const isCurrentRoom = (targetId === Number(activeRoomRef.current));
                    const newUnread = isCurrentRoom ? 0 : Number(payload.unreadCount);

                    const updatedRoom = {
                        ...prevRooms[existingIndex],
                        lastMessageDto: {
                            content: payload.content,
                            createAt: payload.createdAt
                        },
                        unreadCount: newUnread,
                    };
                    const otherRooms = prevRooms.filter((_, idx) => idx !== existingIndex);
                    return [updatedRoom, ...otherRooms];
                });
            } catch (err) {
                console.error("Queue message parse error", err);
                loadRooms();
            }
        }, { id: 'sub-my-rooms' });

        return () => {
            if (sub) sub.unsubscribe();
        };
    }, [connected, subscribe, loadRooms]);

    // [Fix] 모든 채팅방에 구독하여 실시간 목록 업데이트
    useEffect(() => {
        if (!connected || rooms.length === 0) return;

        // 모든 방에 구독 (현재 활성화된 방 제외, 이건 별도로 관리)
        rooms.forEach(room => {
            const roomId = room.chatRoomId || room.id;
            if (!roomId) return;
            
            // 이미 구독 중이면 스킵
            if (subscriptions.current[roomId]) return;

            const subId = `sub-room-${roomId}`;
            const sub = subscribe(`/topic/chat/room/${roomId}`, (message) => {
                try {
                    const payload = JSON.parse(message.body);
                    const messageRoomId = Number(payload.chatRoomId);
                    const currentActiveId = Number(activeRoomRef.current);

                    // 현재 활성화된 방이면 메시지 추가
                    if (messageRoomId === currentActiveId) {
                        setMessages(prev => {
                            if (payload.chatMessageId && prev.some(m => !m.isTemp && m.chatMessageId === payload.chatMessageId)) {
                                return prev;
                            }
                            const isMyMessage = Number(payload.senderId) === Number(currentUserId);
                            if (isMyMessage) {
                                const tempIndex = prev.findIndex(m => m.isTemp && m.content === payload.content);
                                if (tempIndex !== -1) {
                                    const newMsgs = [...prev];
                                    newMsgs[tempIndex] = { ...payload, isTemp: false };
                                    return newMsgs;
                                }
                            }
                            return [...prev, payload];
                        });
                    }

                    // 항상 목록 업데이트 (모든 방에 대해)
                    setRooms(prevRooms => {
                        const roomIndex = prevRooms.findIndex(r => Number(r.chatRoomId || r.id) === messageRoomId);
                        if (roomIndex === -1) return prevRooms;
                        
                        const isMyMessageForCount = Number(payload.senderId) === Number(currentUserId);
                        const updatedRoom = {
                            ...prevRooms[roomIndex],
                            lastMessageDto: { content: payload.content, createAt: payload.createdAt },
                            unreadCount: (messageRoomId === currentActiveId || isMyMessageForCount) 
                                ? 0 
                                : (prevRooms[roomIndex].unreadCount || 0) + 1
                        };
                        const otherRooms = prevRooms.filter((_, idx) => idx !== roomIndex);
                        return [updatedRoom, ...otherRooms];
                    });
                } catch (err) {
                    console.error('[Chat] Failed to process message:', err);
                }
            }, { id: subId });
            
            subscriptions.current[roomId] = sub;
        });

        // Cleanup: 연결 끊기면 모든 구독 해제
        return () => {
            // 정리는 이미 WebSocketContext의 onWebSocketClose에서 처리됨
        };
    }, [connected, rooms, subscribe, currentUserId]);

    const subscribeRoom = useCallback((roomId) => {
        if (!connected || !roomId) return;
        if (subscriptions.current[roomId]) return;

        const subId = `sub-room-${roomId}`;
        const sub = subscribe(`/topic/chat/room/${roomId}`, (message) => {
            try {
                const payload = JSON.parse(message.body);
                const messageRoomId = Number(payload.chatRoomId);
                const currentActiveId = Number(activeRoomRef.current);

                if (messageRoomId !== currentActiveId) {
                    // 목록 갱신만
                } else {
                    setMessages(prev => {
                        if (payload.chatMessageId && prev.some(m => !m.isTemp && m.chatMessageId === payload.chatMessageId)) {
                            return prev;
                        }
                        const isMyMessage = Number(payload.senderId) === Number(currentUserId);
                        if (isMyMessage) {
                            const tempIndex = prev.findIndex(m => m.isTemp && m.content === payload.content);
                            if (tempIndex !== -1) {
                                const newMsgs = [...prev];
                                newMsgs[tempIndex] = { ...payload, isTemp: false };
                                return newMsgs;
                            }
                        }
                        return [...prev, payload];
                    });
                }

                // 목록 업데이트
                setRooms(prevRooms => {
                    const roomIndex = prevRooms.findIndex(r => Number(r.chatRoomId || r.id) === messageRoomId);
                    if (roomIndex === -1) return prevRooms;
                    const isMyMessageForCount = Number(payload.senderId) === Number(currentUserId);
                    const updatedRoom = {
                        ...prevRooms[roomIndex],
                        lastMessageDto: { content: payload.content, createAt: payload.createdAt },
                        unreadCount: (messageRoomId === currentActiveId || isMyMessageForCount) ? 0 : (prevRooms[roomIndex].unreadCount || 0) + 1
                    };
                    const otherRooms = prevRooms.filter((_, idx) => idx !== roomIndex);
                    return [updatedRoom, ...otherRooms];
                });
            } catch (err) {
                console.error('[Chat] Failed to process message:', err);
            }
        }, { id: subId });
        
        subscriptions.current[roomId] = sub;
    }, [connected, subscribe, currentUserId]);

    const unsubscribeRoom = (roomId) => {
        if (!roomId) return;
        if (subscriptions.current[roomId]) {
            subscriptions.current[roomId].unsubscribe();
            delete subscriptions.current[roomId];
        }
    };

    // [New] 과거 메시지 로딩 (Infinite Scroll)
    const handleLoadPrevMessages = async (oldestMessageId) => {
        if (!activeRoomRef.current || !oldestMessageId) return 0;

        const currentRoom = rooms.find(r => String(r.chatRoomId) === String(activeRoomRef.current));
        const apiTargetId = currentRoom?.jobPostingDto?.jobPostingId || activeRoomRef.current;

        console.log(`[Chat] Loading older messages before: ${oldestMessageId}`);
        try {
            const res = await getChatMessages(apiTargetId, { cursor: oldestMessageId, direction: 'BEFORE', size: 20 });
            const prevMessages = parseMessageResponse(res);

            if (prevMessages.length > 0) {
                setMessages(prev => {
                    const existingIds = new Set(prev.map(m => m.chatMessageId));
                    const newUnique = prevMessages.filter(m => !existingIds.has(m.chatMessageId));

                    if (newUnique.length === 0) return prev;

                    const refinedNew = newUnique.map(msg => ({
                        ...msg,
                        chatRoomId: msg.chatRoomId || activeRoomRef.current,
                        senderId: (!msg.senderId && user?.nickname && msg.senderNickname === user.nickname) ? currentUserId : msg.senderId
                    }));

                    const merged = [...refinedNew, ...prev].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
                    return merged;
                });
                return prevMessages.length;
            }
            return 0;
        } catch (error) {
            console.error('Failed to load older messages', error);
            return 0;
        }
    };

    // 채팅방 선택 (메인 로직)
    const handleSelectRoom = async (roomOrId) => {
        let inputId = (typeof roomOrId === 'object' && roomOrId !== null)
            ? (roomOrId.chatRoomId || roomOrId.id || roomOrId.roomId)
            : roomOrId;

        if (!inputId) return;

        let targetRoom = rooms.find(r => String(r.chatRoomId) === String(inputId) || String(r.id) === String(inputId));
        if (!targetRoom) {
            targetRoom = rooms.find(r => String(r.jobPostingDto?.jobPostingId) === String(inputId));
        }

        const roomId = targetRoom ? (targetRoom.chatRoomId || targetRoom.id) : inputId;
        const apiTargetId = targetRoom?.jobPostingDto?.jobPostingId || inputId;

        activeRoomRef.current = roomId;
        unsubscribeRoom(activeRoomId);
        setMessages([]);
        setActiveRoomId(roomId);

        try {
            let initialMessages = [];
            const lastReadId = targetRoom?.lastReadMessageId;

            // [핵심] 안 읽은 메시지 로딩 전략
            if (lastReadId) {
                console.log(`[Chat] lastReadId(${lastReadId}) 존재 -> Cursor 기반 로딩`);
                // Next 30 + Before 5
                const [resNext, resPrev] = await Promise.all([
                    getChatMessages(apiTargetId, { cursor: lastReadId, direction: 'NEXT', size: 30 }),
                    getChatMessages(apiTargetId, { cursor: lastReadId, direction: 'BEFORE', size: 5 })
                ]);

                const listNext = parseMessageResponse(resNext);
                const listPrev = parseMessageResponse(resPrev);

                // 중복 제거 병합
                const msgMap = new Map();
                [...listPrev, ...listNext].forEach(msg => {
                    if (msg.chatMessageId) msgMap.set(String(msg.chatMessageId), msg);
                });
                initialMessages = Array.from(msgMap.values());
            } else {
                console.log(`[Chat] lastReadId 없음 -> 최신 로딩`);
                const res = await getChatMessages(apiTargetId);
                initialMessages = parseMessageResponse(res);
            }

            if (String(activeRoomRef.current) !== String(roomId)) return;

            if (initialMessages.length > 0) {
                initialMessages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

                const history = initialMessages.map(msg => ({
                    ...msg,
                    chatRoomId: msg.chatRoomId || roomId,
                    senderId: (!msg.senderId && user?.nickname && msg.senderNickname === user.nickname) ? currentUserId : msg.senderId
                }));
                setMessages(history);
            } else {
                setMessages([]);
            }
        } catch (error) {
            console.error("메시지 로드 실패", error);
            if (String(activeRoomRef.current) === String(roomId)) setMessages([]);
        }

        sendRead(roomId);
    };

    const handleSendMessage = (content) => {
        if (!activeRoomId || !connected) return;
        const sendingRoomId = activeRoomId;

        const tempMessage = {
            chatMessageId: `temp-${Date.now()}-${Math.random()}`,
            chatRoomId: sendingRoomId,
            content: content,
            senderId: currentUserId,
            senderNickname: user?.nickname || '나',
            senderProfileImageUrl: user?.profileImageUrl,
            createdAt: new Date().toISOString(),
            isTemp: true
        };

        setMessages(prev => {
            if (String(activeRoomRef.current) === String(sendingRoomId)) {
                return [...prev, tempMessage];
            }
            return prev;
        });

        const payload = { chatRoomId: sendingRoomId, content: content };
        publish('/app/chat/message', payload);
    };

    const sendRead = (roomId) => {
        if (!connected || !roomId) return;
        try {
            publish('/app/chat/read', { chatRoomId: roomId, readAt: new Date().toISOString() });
        } catch (e) {
            console.warn(e);
        }
    };

    const handleLeaveRoom = async (roomId) => {
        if (window.confirm("채팅방을 나가시겠습니까?")) {
            unsubscribeRoom(roomId);
            setRooms(prev => prev.filter(r => r.chatRoomId !== roomId));
            if (activeRoomId === roomId) {
                setActiveRoomId(null);
                setMessages([]);
            }
            try {
                await leaveChatRoom(roomId);
                toast.success("채팅방에서 나갔습니다.");
            } catch (error) {
                toast.error("나가기 실패, 목록 복구");
                loadRooms();
            }
        }
    };

    useEffect(() => { loadRooms(); }, [loadRooms]);
    useEffect(() => { if (connected && activeRoomId) subscribeRoom(activeRoomId); }, [connected, activeRoomId]);

    // 공고 진입 처리
    useEffect(() => {
        const targetJobId = location.state?.targetJobId;
        if (targetJobId && rooms.length > 0) {
            const targetRoom = rooms.find(r => r.jobPostingDto?.jobPostingId === targetJobId);
            if (targetRoom) {
                // 이미 해당 방에 있더라도, state가 남아있으면 계속 트리거될 수 있으므로 state 소거가 핵심
                if (targetRoom.chatRoomId !== activeRoomId) {
                    handleSelectRoom(targetRoom.chatRoomId);
                }
                // [Fix] 처리 후 state 초기화하여 무한 루프/회귀 방지
                navigate(location.pathname, { replace: true, state: {} });
            }
        }
    }, [rooms, location.state, activeRoomId, navigate]);

    const activeRoomData = rooms.find(r => r.chatRoomId === activeRoomId);

    return (
        <div className="flex flex-col h-screen bg-gray-50">
            {/* [수정] min-h-0 추가 및 높이 계산 수정 (ChatWindow Scroll Issue Fix) */}
            <div className="flex-1 min-h-0 max-w-[1200px] w-full mx-auto my-8 bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden flex" style={{ height: 'calc(100vh - 100px)' }}>
                <ChatRoomList
                    rooms={rooms}
                    activeRoomId={activeRoomId}
                    onSelectRoom={handleSelectRoom}
                />
                <ChatWindow
                    key={activeRoomId}
                    activeRoom={activeRoomData}
                    lastReadMessageId={activeRoomData?.lastReadMessageId}
                    messages={messages.filter(msg => String(msg.chatRoomId) === String(activeRoomId))}
                    currentUserId={currentUserId}
                    onSendMessage={handleSendMessage}
                    onLeaveRoom={async (roomId) => {
                        await sendRead(roomId);
                        handleLeaveRoom(roomId);
                    }}
                    onReadUpdate={sendRead}
                    onLoadOlderMessages={handleLoadPrevMessages}
                />
            </div>
        </div>
    );
};

export default ChatPage;
