
import { useState, useRef, useLayoutEffect, useEffect, useCallback } from 'react';

// 커스텀 훅: 채팅 스크롤 로직 분리
export const useChatScroll = ({
    messages,
    activeRoom,
    onLoadOlderMessages,
    currentUserId,
    unreadDividerRef,
    messagesEndRef,
    onReadUpdate,
    hasUnread, // 최초 진입 시 읽지 않은 메시지가 있는지 여부 (firstUnreadMessageId 기반)
}) => {
    const scrollContainerRef = useRef(null);
    const [isLoadingOld, setIsLoadingOld] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const prevScrollHeightRef = useRef(0);
    const isAtBottomRef = useRef(true);
    const isInitializedRef = useRef(false);
    const currentRoomIdRef = useRef(null);

    const scrollToBottom = useCallback(() => {
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
        }
    }, []);

    const handleScroll = async (e) => {
        const { scrollTop, scrollHeight, clientHeight } = e.target;

        const isBottom = scrollHeight - scrollTop <= clientHeight + 50;
        isAtBottomRef.current = isBottom;

        if (scrollTop === 0 && !isLoadingOld && hasMore && messages.length > 0 && onLoadOlderMessages) {
            console.log('[useChatScroll] Top reached -> Load older messages');
            setIsLoadingOld(true);
            prevScrollHeightRef.current = scrollHeight;

            try {
                const loadedCount = await onLoadOlderMessages(messages[0].chatMessageId);

                if (typeof loadedCount === 'number' && loadedCount === 0) {
                    setHasMore(false);
                }

                if (loadedCount === 0) {
                    setIsLoadingOld(false);
                }
            } catch (error) {
                console.error("Failed to load older messages", error);
                setIsLoadingOld(false);
            }
        }
    };

    useLayoutEffect(() => {
        if (isLoadingOld && scrollContainerRef.current) {
            const newScrollHeight = scrollContainerRef.current.scrollHeight;
            const diff = newScrollHeight - prevScrollHeightRef.current;

            if (diff > 0) {
                scrollContainerRef.current.scrollTop = diff;
                setIsLoadingOld(false);
            } else {
                setIsLoadingOld(false);
            }
        }
    }, [messages, isLoadingOld]);

    // 1. 방 변경 초기화 (useEffect 분리)
    useEffect(() => {
        const roomId = activeRoom?.chatRoomId;
        if (currentRoomIdRef.current !== roomId) {
            isInitializedRef.current = false;
            currentRoomIdRef.current = roomId;
            setIsLoadingOld(false);
            setHasMore(true);
            isAtBottomRef.current = true;
        }
    }, [activeRoom?.chatRoomId]);

    // 2. 초기 진입 및 새 메시지 스크롤 처리 (useLayoutEffect로 변경)
    useLayoutEffect(() => {
        if (!messages || messages.length === 0 || !scrollContainerRef.current) return;

        // 초기 진입 (Initial Load)
        if (!isInitializedRef.current) {
            const hasInitialUnread = !!hasUnread;
            const container = scrollContainerRef.current;

            if (hasInitialUnread && unreadDividerRef.current) {
                // [Fix] scrollIntoView 대신 offsetTop을 사용하여 컨테이너 내부에서만 이동
                const dividerOffset = unreadDividerRef.current.offsetTop;
                // 디바이더가 대화창 중간쯤 오도록 조정
                container.scrollTop = dividerOffset - (container.clientHeight / 2);
                isInitializedRef.current = true;
                isAtBottomRef.current = false;
            } else {
                // 맨 아래로 이동
                container.scrollTop = container.scrollHeight;
                isInitializedRef.current = true;
                isAtBottomRef.current = true;
            }
        }
        // 일반 업데이트 (New Message)
        else if (!isLoadingOld) {
            const lastMsg = messages[messages.length - 1];
            const isMyMessage = lastMsg && String(lastMsg.senderId) === String(currentUserId);
            const wasAtBottom = isAtBottomRef.current;

            if (isMyMessage || wasAtBottom) {
                scrollToBottom();
            }
        }
    }, [messages, hasUnread, currentUserId, unreadDividerRef, messagesEndRef, isLoadingOld, scrollToBottom]);

    // 3. Cleanup (Encapsulated)
    useEffect(() => {
        return () => {
            if (currentRoomIdRef.current && onReadUpdate) {
                onReadUpdate(currentRoomIdRef.current);
            }
        };
    }, [onReadUpdate]);

    return {
        scrollContainerRef,
        handleScroll,
        isLoadingOld,
        hasMore,
        scrollToBottom
    };
};
