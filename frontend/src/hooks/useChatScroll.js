import { useState, useRef, useLayoutEffect, useEffect, useCallback } from 'react';

// 커스텀 훅: 채팅 스크롤 로직 분리
export const useChatScroll = ({ messages, activeRoom, onLoadOlderMessages, currentUserId, unreadDividerRef, messagesEndRef }) => {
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

        // Smart Scroll check
        const isBottom = scrollHeight - scrollTop <= clientHeight + 50;
        isAtBottomRef.current = isBottom;

        // Infinite Scroll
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

    // Anchor Scrolling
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

    // 분리선 감시 (IntersectionObserver)
    useEffect(() => {
        const observerTarget = unreadDividerRef.current;
        // 이미 사라졌거나(!isDividerVisible), 대상이 없으면 옵저버 미생성
        if (!observerTarget || !isDividerVisible) return;

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                // 화면 밖으로 사라졌고( !isIntersecting ), 위쪽으로 사라졌을 때( top < 0 )
                if (!entry.isIntersecting && entry.boundingClientRect.top < 0) {
                    setIsDividerVisible(false); // 분리선 숨김 처리
                    // 한 번 숨겨지면, 이 effect는 isDividerVisible 의존성에 의해 재실행되고,
                    // 위의 if (!isDividerVisible) return; 에 걸려서 observer가 아예 해제 상태로 유지됨.
                }
            });
        }, {
            root: scrollContainerRef.current,
            threshold: 0
        });

        observer.observe(observerTarget);
        return () => observer.disconnect();
    }, [isDividerVisible, messages, unreadDividerRef]);
    // messages가 바뀌면 DOM ref가 변할 수 있으므로 포함

    // 방 변경 및 초기 진입/새 메시지 로직
    useEffect(() => {
        const roomId = activeRoom?.chatRoomId;

        // 1. 방 변경 초기화
        if (currentRoomIdRef.current !== roomId) {
            isInitializedRef.current = false;
            currentRoomIdRef.current = roomId;
            setIsLoadingOld(false);
            setHasMore(true);
            isAtBottomRef.current = true;
            setIsDividerVisible(true); // 방 바뀌면 다시 보임
        }

        if (!messages || messages.length === 0) return;

        // 2. 초기 진입 (Initial Load)
        if (!isInitializedRef.current) {
            const hasUnread = activeRoom?.unreadCount > 0;

            requestAnimationFrame(() => {
                let isActionTaken = false;

                if (hasUnread) {
                    if (unreadDividerRef.current) {
                        try {
                            unreadDividerRef.current.scrollIntoView({ block: 'center', behavior: 'auto' });
                            isActionTaken = true;
                            // 분리선으로 이동했으니 바닥 아님
                            isAtBottomRef.current = false;
                        } catch (e) { }
                    } else {
                        // Ghost Divider 등
                        isActionTaken = true;
                        isAtBottomRef.current = false;
                    }
                } else {
                    // 다 읽음 -> 하단
                    if (messagesEndRef.current) {
                        messagesEndRef.current.scrollIntoView({ behavior: 'auto' });
                        isActionTaken = true;
                        isAtBottomRef.current = true;
                    }
                }

                if (isActionTaken) {
                    isInitializedRef.current = true;
                }
            });
        }
        // 3. 일반 업데이트 (New Message)
        else {
            if (!isLoadingOld) {
                const lastMsg = messages[messages.length - 1];
                const isMyMessage = lastMsg && String(lastMsg.senderId) === String(currentUserId);
                const wasAtBottom = isAtBottomRef.current;

                if (isMyMessage || wasAtBottom) {
                    scrollToBottom();
                }
            }
        }
    }, [messages, activeRoom?.chatRoomId, activeRoom?.unreadCount, currentUserId, unreadDividerRef, messagesEndRef, isLoadingOld, scrollToBottom]);

    return {
        scrollContainerRef,
        handleScroll,
        isLoadingOld,
        hasMore,
        isDividerVisible,
        currentRoomIdRef, // cleanup 용도로 노출
        scrollToBottom
    };
};
