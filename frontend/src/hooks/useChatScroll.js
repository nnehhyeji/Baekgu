
import { useState, useRef, useLayoutEffect, useEffect, useCallback } from 'react';

// 커스텀 훅: 채팅 스크롤 로직 분리
export const useChatScroll = ({ messages, activeRoom, onLoadOlderMessages, currentUserId, unreadDividerRef, messagesEndRef, onReadUpdate }) => {
    const scrollContainerRef = useRef(null);
    const [isLoadingOld, setIsLoadingOld] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const prevScrollHeightRef = useRef(0);
    const isAtBottomRef = useRef(true);
    const isInitializedRef = useRef(false);
    const currentRoomIdRef = useRef(null);
    const [isDividerVisible, setIsDividerVisible] = useState(true);

    const scrollToBottom = useCallback(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messagesEndRef]);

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

    useEffect(() => {
        const observerTarget = unreadDividerRef.current;
        if (!observerTarget || !isDividerVisible) return;

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting && entry.boundingClientRect.top < 0) {
                    setIsDividerVisible(false);
                }
            });
        }, {
            root: scrollContainerRef.current,
            threshold: 0
        });

        observer.observe(observerTarget);
        return () => observer.disconnect();
    }, [isDividerVisible, messages, unreadDividerRef]);

    // 1. 방 변경 초기화 (useEffect 분리)
    useEffect(() => {
        const roomId = activeRoom?.chatRoomId;
        if (currentRoomIdRef.current !== roomId) {
            isInitializedRef.current = false;
            currentRoomIdRef.current = roomId;
            setIsLoadingOld(false);
            setHasMore(true);
            isAtBottomRef.current = true;
            setIsDividerVisible(true);
        }
    }, [activeRoom?.chatRoomId]);

    // 2. 초기 진입 및 새 메시지 스크롤 처리 (useLayoutEffect로 변경)
    useLayoutEffect(() => {
        if (!messages || messages.length === 0) return;

        // 초기 진입 (Initial Load)
        if (!isInitializedRef.current) {
            const hasUnread = activeRoom?.unreadCount > 0;

            let isActionTaken = false;

            if (hasUnread) {
                if (unreadDividerRef.current) {
                    try {
                        unreadDividerRef.current.scrollIntoView({ block: 'center', behavior: 'auto' });
                        isActionTaken = true;
                        isAtBottomRef.current = false;
                    } catch (e) { }
                } else {
                    isActionTaken = true;
                    isAtBottomRef.current = false;
                }
            } else {
                if (messagesEndRef.current) {
                    messagesEndRef.current.scrollIntoView({ behavior: 'auto' });
                    isActionTaken = true;
                    isAtBottomRef.current = true;
                }
            }

            if (isActionTaken) {
                isInitializedRef.current = true;
            }
        }
        // 일반 업데이트 (New Message)
        else {
            if (!isLoadingOld) {
                const lastMsg = messages[messages.length - 1];
                const isMyMessage = lastMsg && String(lastMsg.senderId) === String(currentUserId);
                const wasAtBottom = isAtBottomRef.current;

                // [Fix] Only auto-scroll if user was already at bottom
                // Don't force scroll when user is manually scrolling up
                if (wasAtBottom) {
                    scrollToBottom();
                } else if (isMyMessage) {
                    // For own messages, only scroll if relatively close to bottom
                    const container = scrollContainerRef.current;
                    if (container) {
                        const { scrollTop, scrollHeight, clientHeight } = container;
                        const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
                        // Only auto-scroll if within 200px of bottom
                        if (distanceFromBottom < 200) {
                            scrollToBottom();
                        }
                    }
                }
            }
        }
    }, [messages, activeRoom?.unreadCount, currentUserId, unreadDividerRef, messagesEndRef, isLoadingOld, scrollToBottom]);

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
        isDividerVisible,
        scrollToBottom
    };
};
