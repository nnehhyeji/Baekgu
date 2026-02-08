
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
import useModalStore from '../store/useModalStore';

const ChatPage = () => {
    const { token, user } = useAuthStore();
    const location = useLocation();
    const navigate = useNavigate();
    const { openConfirm } = useModalStore();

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
    // [New] '여기까지 읽었습니다' 구분선을 위한 ID 스냅샷
    const [firstUnreadMessageId, setFirstUnreadMessageId] = useState(null);

    // activeRoomId 참조용 Ref
    const activeRoomRef = useRef(null);

    useEffect(() => {
        activeRoomRef.current = activeRoomId;
    }, [activeRoomId]);

    // Track which rooms are currently subscribed (for diff management)
    const subscribedRoomIdsRef = useRef(new Set());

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
        if (!token) return; // token 없으면 의미 없음

        // User Queue 구독 (내 채팅방 리스트 갱신용)
        subscribe('/user/queue/chat-rooms', (message) => {
            try {
                const payload = JSON.parse(message.body);

                setRooms(prevRooms => {
                    const targetId = Number(payload.chatRoomId);
                    const existingIndex = prevRooms.findIndex(
                        r => Number(r.chatRoomId || r.id) === targetId
                    );

                    if (existingIndex === -1) {
                        // 해당 방이 현재 목록에 없으면 무시 (필요 시 전체 재조회로 보완)
                        return prevRooms;
                    }

                    const isCurrentRoom = (targetId === Number(activeRoomRef.current));
                    const newUnread = isCurrentRoom ? 0 : Number(payload.unreadCount);

                    const isMessageEvent = payload.memberCount !== null && payload.memberCount !== undefined;

                    // ✅ 읽음 처리 이벤트(단순 unreadCount 변경): 정렬 유지
                    if (!isMessageEvent) {
                        const updatedRoom = {
                            ...prevRooms[existingIndex],
                            unreadCount: newUnread,
                        };
                        const next = [...prevRooms];
                        next[existingIndex] = updatedRoom;
                        return next;
                    }

                    // ✅ 메시지 전송/수신 이벤트: 마지막 메시지 정보 갱신 + 해당 방을 상단으로 이동
                    const prevRoom = prevRooms[existingIndex];
                    const updatedRoom = {
                        ...prevRoom,
                        lastMessageDto: {
                            messageId: payload.lastMessageId ?? prevRoom?.lastMessageDto?.messageId,
                            content: payload.content,
                            createAt: payload.createdAt,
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
            unsubscribe('sub-my-rooms');
        };
    }, [token, subscribe, unsubscribe, loadRooms]);

    // [Fix] Diff-based room subscription management (재연결 안전)
    useEffect(() => {
        if (!token) return;

        const nextRoomIds = new Set(
            rooms.map(r => String(r.chatRoomId || r.id)).filter(Boolean)
        );

        // 1) 새로 추가된 방 구독
        for (const roomId of nextRoomIds) {
            if (subscribedRoomIdsRef.current.has(roomId)) continue;

            const subId = `sub-room-${roomId}`;
            subscribe(`/topic/chat/room/${roomId}`, (message) => {
                try {
                    const payload = JSON.parse(message.body);
                    const currentActiveId = String(activeRoomRef.current);

                    // 현재 활성화된 방이면 메시지만 추가
                    if (String(roomId) === currentActiveId) {
                        setMessages(prev => {
                            if (payload.chatMessageId && prev.some(m => !m.isTemp && String(m.chatMessageId) === String(payload.chatMessageId))) {
                                return prev;
                            }
                            const isMyMessage = String(payload.senderId) === String(currentUserId);
                            if (isMyMessage) {
                                const tempIndex = prev.findIndex(m => m.isTemp && m.content === payload.content);
                                if (tempIndex !== -1) {
                                    const cp = [...prev];
                                    cp[tempIndex] = { ...payload, isTemp: false };
                                    return cp;
                                }
                            }
                            return [...prev, payload];
                        });

                        // [New] 활성화된 방에서 메시지 수신 시 즉시 읽음 처리 (내 메시지가 아니면)
                        if (String(payload.senderId) !== String(currentUserId)) {
                            sendRead(roomId);
                        }
                    }
                } catch (e) {
                    console.error('[Chat] topic parse error', e);
                }
            }, { id: subId });

            subscribedRoomIdsRef.current.add(roomId);
        }

        // 2) 삭제된 방 구독 해제
        for (const prevRoomId of Array.from(subscribedRoomIdsRef.current)) {
            if (nextRoomIds.has(prevRoomId)) continue;

            unsubscribe(`sub-room-${prevRoomId}`);
            subscribedRoomIdsRef.current.delete(prevRoomId);
        }

        // cleanup: diff 로직으로 처리되므로 명시적 cleanup 불필요
    }, [rooms, token, subscribe, unsubscribe, currentUserId]);

    // [New] 과거 메시지 로딩 (Infinite Scroll)
    const handleLoadPrevMessages = async (oldestMessageId) => {
        if (!activeRoomRef.current || !oldestMessageId) return 0;

        const currentRoom = rooms.find(r => String(r.chatRoomId) === String(activeRoomRef.current));
        const apiTargetId = currentRoom?.jobPostingDto?.jobPostingId || activeRoomRef.current; // JobID 우선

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

        // [Fix] 동일한 방을 클릭했을 때 불필요한 재로딩 및 스크롤 튐 방지
        if (String(activeRoomId) === String(roomId)) {
            console.log('[Chat] Same room clicked, skipping reload');
            return;
        }

        activeRoomRef.current = roomId;
        // [Fix] 구독 해제하지 않음 - 모든 방을 계속 구독 유지
        setMessages([]);
        setActiveRoomId(roomId);
        setFirstUnreadMessageId(null); // 초기화

        try {
            // 1. Load latest messages with dynamic size
            const unread = targetRoom?.unreadCount || 0;
            const fetchSize = unread > 40 ? Math.min(unread + 5, 100) : 40;
            console.log(`[Chat] Dynamic Fetch: unread=${unread}, size=${fetchSize}`);

            const res = await getChatMessages(apiTargetId, { size: fetchSize });
            let initialMessages = parseMessageResponse(res);

            if (String(activeRoomRef.current) !== String(roomId)) return;

            if (initialMessages.length > 0) {
                // ASC Sorting
                initialMessages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

                // 2. Unread Snapshot Logic
                if (unread > 0) {
                    let firstUnreadIndex = initialMessages.length - unread;
                    // 안 읽은 게 로딩된 것보다 더 많으면 맨 위 메시지를 기준으로 잡음
                    if (firstUnreadIndex < 0) firstUnreadIndex = 0;

                    const firstMsg = initialMessages[firstUnreadIndex];
                    if (firstMsg) {
                        setFirstUnreadMessageId(firstMsg.chatMessageId);
                        console.log(`[Chat] Unread Snapshot: ${unread}, First Unread Msg ID: ${firstMsg.chatMessageId}, Index: ${firstUnreadIndex}`);
                    }
                } else if (unread === 0 && initialMessages.length > 0) {
                    // unread가 0이어도 마지막 메시지 읽음 처리를 확실히 하기 위해 로직상 추가 가능하지만
                    // 구분선은 안 보임
                    setFirstUnreadMessageId(null);
                }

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

    const handleSendMessage = useCallback((content) => {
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
    }, [activeRoomId, connected, currentUserId, user, publish]);

    const sendRead = useCallback((roomId) => {
        if (!connected || !roomId) return;
        try {
            publish('/app/chat/read', { chatRoomId: roomId, readAt: new Date().toISOString() });

            // [Fix] 읽음 처리 시 로컬 상태 즉시 업데이트 (서버 응답 대기 않고)
            setRooms(prevRooms => {
                const roomIndex = prevRooms.findIndex(r => Number(r.chatRoomId || r.id) === Number(roomId));
                if (roomIndex === -1) return prevRooms;

                const updatedRoom = {
                    ...prevRooms[roomIndex],
                    unreadCount: 0
                };
                return [
                    ...prevRooms.slice(0, roomIndex),
                    updatedRoom,
                    ...prevRooms.slice(roomIndex + 1)
                ];
            });
        } catch (e) {
            console.warn(e);
        }
    }, [connected, publish]);

    const handleLeaveRoom = useCallback(async (roomId) => {
        openConfirm({
            title: "채팅방 나가기",
            message: "채팅방을 나가시겠습니까?",
            onConfirm: async () => {
                // [Fix] Provider를 통해 구독 해제
                unsubscribe(`sub-room-${roomId}`);
                subscribedRoomIdsRef.current.delete(String(roomId));

                setRooms(prev => prev.filter(r => String(r.chatRoomId) !== String(roomId)));
                if (String(activeRoomId) === String(roomId)) {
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
        });
    }, [unsubscribe, activeRoomId, loadRooms, openConfirm]);

    useEffect(() => { loadRooms(); }, [loadRooms]);
    // [Removed] subscribeRoom useEffect - 모든 방 자동 구독으로 대체됨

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
        <div className="flex flex-col h-screen bg-black">
            {/* [수정] 컨테이너를 상단으로 더 올리고(mt-6) 하단 여백을 넓혀(mb-28) 시각적 무게중심 조정 */}
            <div className="flex-1 min-h-0 max-w-[1000px] w-full mx-auto mt-6 mb-28 bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden flex" style={{ height: 'calc(100vh - 190px)' }}>
                <ChatRoomList
                    rooms={rooms}
                    activeRoomId={activeRoomId}
                    onSelectRoom={handleSelectRoom}
                />
                <ChatWindow
                    key={activeRoomId}
                    activeRoom={activeRoomData}
                    firstUnreadMessageId={firstUnreadMessageId}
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
