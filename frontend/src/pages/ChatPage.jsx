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
            // [수정] Handshake 인증을 위해 쿼리 파라미터로 토큰 전달
            brokerURL: `${WS_BASE_URL}?token=${token}`,
            connectHeaders: {
                Authorization: `Bearer ${token}`,
                token: token // [추가] 백엔드 호환성: Authorization 헤더 외에 token 헤더도 전송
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
        // [정합성 체크] roomId가 정확한지 확인
        let inputId = null;
        if (typeof roomOrId === 'object' && roomOrId !== null) {
            inputId = roomOrId.chatRoomId || roomOrId.id || roomOrId.roomId;
        } else {
            inputId = roomOrId;
        }

        if (!inputId) {
            console.error("Invalid Room ID:", roomOrId);
            return;
        }

        // rooms 목록에서 실제 존재하는 방인지 확인 (ID 매칭)
        let targetRoom = rooms.find(r =>
            String(r.chatRoomId) === String(inputId) ||
            String(r.id) === String(inputId)
        );

        // 만약 ID로 못 찾았다면, 혹시 jobPostingId로 넘어왔는지 확인 (Fallback)
        if (!targetRoom) {
            targetRoom = rooms.find(r => String(r.jobPostingDto?.jobPostingId) === String(inputId));
            if (targetRoom) {
                console.log(`[Chat] 매칭되는 방을 jobPostingId(${inputId})로 찾았습니다 -> chatRoomId: ${targetRoom.chatRoomId}`);
            }
        }

        // 최종 사용할 ID 결정 (소켓용)
        const roomId = targetRoom ? (targetRoom.chatRoomId || targetRoom.id) : inputId;
        console.log(`[Chat] Selecting room. Input: ${inputId}, Resolved: ${roomId}`);

        // [핵심 수정] API 조회용 ID 분리 (JobPostingId 사용)
        // API 문서를 확인한 결과 /messages 엔드포인트는 PathVariable로 jobPostingId를 요구함.
        // 따라서 방 정보가 있다면 jobPostingId를 우선 사용하고, 없다면 roomId를 그대로 사용(Fallback).
        const apiTargetId = targetRoom?.jobPostingDto?.jobPostingId || inputId;
        console.log(`[Chat] API Request ID: ${apiTargetId} (RoomID: ${roomId})`);

        // [핵심 해결책 1] 상태 변경 전에 Ref 즉시 업데이트 (소켓 필터링 기준 변경 & Race Condition 기준점)
        // 소켓은 RoomID 기준이므로 roomId 저장
        activeRoomRef.current = roomId;

        // 이전 방 구독 해제
        unsubscribeRoom(activeRoomId);

        setMessages([]); // 메시지창 비우기 (UI 깜빡임 방지 및 데이터 혼합 방지)
        setActiveRoomId(roomId); // UI 상태는 RoomID 기준

        // 히스토리 가져오기 (JobPostingId로 요청)
        try {
            const res = await getChatMessages(apiTargetId);

            // [Race Condition 방지] 
            // 데이터를 받아온 시점에 사용자가 이미 다른 방으로 이동했다면 이 데이터는 버림
            if (String(activeRoomRef.current) !== String(roomId)) {
                console.warn(`[Chat] 데이터 수신 중 방이 변경되어 무시함. (요청: ${roomId}, 현재: ${activeRoomRef.current})`);
                return;
            }

            console.log('[Chat] 메시지 히스토리 응답:', res);

            // [수정: 데이터 구조 유연성 확보]
            // API가 response.data만 반환하는지, 래퍼가 있는지 등 다양한 상황 고려
            let msgList = [];
            // Case 1: res가 바로 객체이고 내부에 chatMessageResponseDtos가 있음
            if (res && res.chatMessageResponseDtos) {
                msgList = res.chatMessageResponseDtos;
            }
            // Case 2: res.data 내부에 chatMessageResponseDtos가 있음 (API 래퍼)
            else if (res && res.data && res.data.chatMessageResponseDtos) {
                msgList = res.data.chatMessageResponseDtos;
            }
            // Case 3: res가 배열임
            else if (Array.isArray(res)) {
                msgList = res;
            }
            // Case 4: res.data가 배열임
            else if (res && Array.isArray(res.data)) {
                msgList = res.data;
            }

            if (msgList && Array.isArray(msgList)) {
                // [수정] 데이터 정합성 보정 (chatRoomId 주입 및 senderId 누락 대응)
                const history = msgList.map(msg => {
                    let finalSenderId = msg.senderId;

                    // senderId가 없는 경우 닉네임 비교로 추론 (백엔드 수정 전 임시 조치)
                    // user 정보가 있을 때만 비교하되, user가 없을 수도 있으니 옵셔널 체이닝 주의
                    if (!finalSenderId && user?.nickname && msg.senderNickname === user.nickname) {
                        // console.log(`[Chat] senderId Missing -> Nickname Match(${msg.senderNickname}) -> Assigning currentUserId`);
                        finalSenderId = currentUserId;
                    }

                    return {
                        ...msg,
                        chatRoomId: msg.chatRoomId || roomId, // ID 필터링 통과용 주입
                        senderId: finalSenderId
                    };
                }).reverse();

                setMessages(history);
            } else {
                console.warn('[Chat] 히스토리 데이터 없음 또는 구조 불일치', res);
                setMessages([]);
            }
        } catch (error) {
            // 에러 발생 시에도 현재 방이 바뀌었는지 체크
            if (String(activeRoomRef.current) === String(roomId)) {
                console.error("메시지 로드 실패", error);
                setMessages([]);
            }
        }

        // 새 방 구독은 useEffect([connected, activeRoomId])에서 처리됨 (혹은 여기서 직접 호출 가능)
        // 여기서는 useEffect 의존성에 activeRoomId가 있으므로 자동 호출됨.

        // 읽음 처리 전송 (소켓은 RoomID 기준)
        sendRead(roomId);
    };

    // activeRoomId를 콜백 내부에서 실시간으로 참조하기 위한 Ref
    const activeRoomRef = useRef(null);
    useEffect(() => {
        activeRoomRef.current = activeRoomId;
    }, [activeRoomId]);



    // 방 구독 로직
    const subscribeRoom = (roomId) => {
        if (!clientRef.current?.active || !roomId) return;

        // 이미 구독 중인 방이면 재구독 하지 않음 (중복 방지)
        if (subscriptions.current[roomId]) {
            return; // 로그 과다 방지를 위해 리턴만
        }

        console.log(`[Chat] Subscribing new room: ${roomId}`);
        const subId = `sub-room-${roomId}`;

        const sub = clientRef.current.subscribe(`/topic/chat/room/${roomId}`, (message) => {
            try {
                const payload = JSON.parse(message.body);
                // console.log('[Chat] 메시지 수신:', payload);

                // 1. 방 번호 체크 (다른 방 메시지 무시)
                const messageRoomId = Number(payload.chatRoomId);
                const currentActiveId = Number(activeRoomRef.current);

                // 현재 보고 있는 방의 메시지가 아니면 무시 (단, 목록 갱신은 아래에서 처리)
                if (messageRoomId !== currentActiveId) {
                    // 목록 갱신 로직으로 이동
                } else {
                    setMessages(prev => {
                        // 2. 이미 있는 메시지인지 ID로 확인 (중복 방지)
                        if (payload.chatMessageId && prev.some(m => !m.isTemp && m.chatMessageId === payload.chatMessageId)) {
                            return prev;
                        }

                        // 3. [핵심] 내가 보낸 메시지인지 확인 (API 수정으로 senderId 보장됨)
                        const isMyMessage = Number(payload.senderId) === Number(currentUserId);

                        if (isMyMessage) {
                            // 내가 보낸 거라면, 임시 메시지(isTemp=true)를 찾아 교체
                            const tempIndex = prev.findIndex(m =>
                                m.isTemp && m.content === payload.content
                            );

                            if (tempIndex !== -1) {
                                console.log('[Chat] Optimistic match found -> Replacing temp message');
                                const newMsgs = [...prev];
                                newMsgs[tempIndex] = { ...payload, isTemp: false };
                                return newMsgs;
                            }
                        }

                        // 4. 남이 보낸 거거나, 내 거지만 임시 메시지를 못 찾았으면 추가
                        return [...prev, payload];
                    });
                }

                // 2. 채팅방 목록 실시간 업데이트 (썸네일, 읽음 수)
                setRooms(prevRooms => {
                    const roomIndex = prevRooms.findIndex(r =>
                        Number(r.chatRoomId || r.id) === messageRoomId
                    );
                    if (roomIndex === -1) return prevRooms;

                    const isMyMessageForCount = Number(payload.senderId) === Number(currentUserId);

                    const updatedRoom = {
                        ...prevRooms[roomIndex],
                        lastMessageDto: {
                            content: payload.content,
                            createAt: payload.createdAt
                        },
                        // 현재 보고 있는 방이거나 내가 보낸 메시지면 0 초기화(또는 유지), 아니면 +1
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

        const sendingRoomId = activeRoomId; // 전송 시점의 방 ID 캡처

        // [사용자 피드백 반영] 옵티미스틱 UI(Optimistic UI) 업데이트 로직
        // 서버 응답을 기다리지 않고 즉시 화면에 메시지를 표시하여 사용자 경험(UX) 향상
        const tempId = `temp-${Date.now()}-${Math.random()}`;
        const tempMessage = {
            chatMessageId: tempId,
            chatRoomId: sendingRoomId,
            content: content,
            senderId: currentUserId, // 현재 사용자 ID 사용
            senderNickname: user?.nickname || '나', // 닉네임이 없으면 기본값
            senderProfileImageUrl: user?.profileImageUrl, // 내 프로필 이미지 (있다면)
            createdAt: new Date().toISOString(),
            isTemp: true // 임시 메시지 플래그 (이후 실제 메시지로 교체됨)
        };

        // 화면 갱신: 현재 내가 보고 있는 방이 여전히 전송하려던 방과 같을 때만 추가
        setMessages(prev => {
            if (String(activeRoomRef.current) === String(sendingRoomId)) {
                console.log('[Chat] Optimistic Update: 임시 메시지 추가', tempMessage);
                return [...prev, tempMessage];
            }
            console.log('[Chat] Optimistic Update: 방이 변경되어 임시 메시지 추가 건너뜀');
            return prev;
        });

        // 서버로 실제 메시지 전송
        // 서버로 실제 메시지 전송
        const payload = {
            chatRoomId: sendingRoomId,
            content: content
            // senderId 제거: 백엔드는 토큰에서 유저 식별 (DTO 불일치 에러 방지)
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
            readAt: new Date().toISOString()
        };

        try {
            clientRef.current.publish({
                destination: '/app/chat/read',
                body: JSON.stringify(payload),
                headers: { Authorization: `Bearer ${token}` }
            });
        } catch (error) {
            console.warn('[Chat] 읽음 처리 전송 실패 (소켓 연결 불안정):', error);
        }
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
                {/* key를 부여하여 방이 바뀔 때마다 컴포넌트를 새로 그려서 입력창 내용(state) 등이 초기화되도록 함 */}
                {/* [핵심 해결책 2] 렌더링 시점에 ID 필터링하여 혼입 원천 차단 */}
                <ChatWindow
                    key={activeRoomId}
                    activeRoom={activeRoomData}
                    messages={messages.filter(msg => {
                        // tempMessage 등의 chatRoomId가 숫자일수도, 문자일수도 있으므로 String 변환 비교
                        // chatRoomId가 없는 메시지(시스템 등)는 일단 통과시킬지 고민 필요하나,
                        // 현재 로직상 모든 메시지에 chatRoomId가 있으므로 필터링 적용
                        return String(msg.chatRoomId) === String(activeRoomId);
                    })}
                    currentUserId={currentUserId}
                    onSendMessage={handleSendMessage}
                    onLeaveRoom={handleLeaveRoom}
                />
            </div>
        </div>
    );
};

export default ChatPage;
