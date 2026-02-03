
import React, { useEffect, useRef, useState, useLayoutEffect } from 'react';
import { formatMessageTime } from '../../../utils/dateUtils';

const ChatWindow = ({ activeRoom, messages, currentUserId, onSendMessage, onLeaveRoom, lastReadMessageId, onReadUpdate, onLoadOlderMessages }) => {
    const [inputText, setInputText] = useState('');
    const messagesEndRef = useRef(null);
    const textareaRef = useRef(null);
    const unreadDividerRef = useRef(null);

    // Infinite Scroll 관련 Refs & State
    const scrollContainerRef = useRef(null);
    const [isLoadingOld, setIsLoadingOld] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const prevScrollHeightRef = useRef(0);
    const isAtBottomRef = useRef(true);

    const isInitializedRef = useRef(false);
    const currentRoomIdRef = useRef(null);

    // 분리선 표시 여부 State 체크
    const [isDividerVisible, setIsDividerVisible] = useState(true);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const handleScroll = async (e) => {
        const { scrollTop, scrollHeight, clientHeight } = e.target;

        // Smart Scroll check
        const isBottom = scrollHeight - scrollTop <= clientHeight + 50;
        isAtBottomRef.current = isBottom;

        // Infinite Scroll
        if (scrollTop === 0 && !isLoadingOld && hasMore && messages.length > 0 && onLoadOlderMessages) {
            console.log('[ChatWindow] Top reached -> Load older messages');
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
    }, [messages]);

    // 분리선 감시 (IntersectionObserver)
    useEffect(() => {
        const observerTarget = unreadDividerRef.current;
        if (!observerTarget || !isDividerVisible) return;

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting && entry.boundingClientRect.top < 0) {
                    setIsDividerVisible(false); // 안 보이게 처리
                }
            });
        }, {
            root: scrollContainerRef.current,
            threshold: 0
        });

        observer.observe(observerTarget);
        return () => observer.disconnect();
    }, [isDividerVisible, messages]);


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

        if (!messages || messages.length === 0) return;

        if (!isInitializedRef.current) {
            const hasUnread = activeRoom?.unreadCount > 0;

            requestAnimationFrame(() => {
                let isActionTaken = false;

                if (hasUnread) {
                    if (unreadDividerRef.current) {
                        try {
                            unreadDividerRef.current.scrollIntoView({ block: 'center', behavior: 'auto' });
                            isActionTaken = true;
                            isAtBottomRef.current = false;
                        } catch (e) { }
                    } else {
                        // Ghost Divider가 렌더링되었다면 거기에 ref가 붙었을 것임.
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
            });
        }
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
    }, [messages, activeRoom?.chatRoomId, activeRoom?.unreadCount]);

    useEffect(() => {
        return () => {
            if (currentRoomIdRef.current && onReadUpdate) {
                onReadUpdate(currentRoomIdRef.current);
            }
        };
    }, [onReadUpdate]);


    const handleSend = () => {
        if (!inputText.trim()) return;
        onSendMessage(inputText);
        setInputText('');
        scrollToBottom();
        if (textareaRef.current) textareaRef.current.style.height = 'auto';
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleInput = (e) => {
        setInputText(e.target.value);
        e.target.style.height = 'auto';
        e.target.style.height = `${e.target.scrollHeight}px`;
    };

    if (!activeRoom) {
        return (
            <div className="flex-1 bg-white flex items-center justify-center text-gray-400">
                <div className="text-center">
                    <p className="mb-2 text-5xl">💬</p>
                    <p>채팅방을 선택하여 대화를 시작해보세요.</p>
                </div>
            </div>
        );
    }

    const jobPosting = activeRoom.jobPostingDto || {};

    const hasUnread = activeRoom.unreadCount > 0;
    const hasDividerMatch = messages.some(m => String(m.chatMessageId) === String(lastReadMessageId));
    const showGhostDivider = hasUnread && !hasDividerMatch && messages.length > 0;

    const dividerStyle = {
        transition: 'opacity 0.5s ease-out, height 0.5s ease-out, margin 0.5s ease-out',
        opacity: isDividerVisible ? 1 : 0,
        height: isDividerVisible ? 'auto' : 0,
        margin: isDividerVisible ? '1.5rem 0' : 0,
        overflow: 'hidden',
        pointerEvents: isDividerVisible ? 'auto' : 'none'
    };

    return (
        <div className="flex-1 flex flex-col bg-white h-full relative">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white z-10 shadow-sm">
                <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                        <h2 className="text-lg font-bold text-gray-800">{jobPosting.companyName}</h2>
                        {jobPosting.jobTitle && (
                            <span className="text-sm text-gray-500 font-normal truncate max-w-[300px]">
                                - {jobPosting.jobTitle}
                            </span>
                        )}
                    </div>
                </div>
                <button
                    type="button"
                    onClick={(e) => {
                        e.preventDefault();
                        onLeaveRoom(activeRoom.chatRoomId);
                    }}
                    className="flex items-center gap-1 text-gray-400 hover:text-red-500 transition-colors text-sm px-3 py-1.5 hover:bg-red-50 rounded-lg"
                >
                    <span>채팅 나가기</span>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
                    </svg>
                </button>
            </div>

            <div
                ref={scrollContainerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto px-6 pt-6 pb-2 bg-white custom-scrollbar flex flex-col gap-3"
            >
                {isLoadingOld && hasMore && (
                    <div className="flex justify-center py-2">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-500"></div>
                    </div>
                )}

                {showGhostDivider && (
                    <div ref={unreadDividerRef} style={dividerStyle} className="flex items-center justify-center animate-fade-in-up">
                        <div className="h-[1px] bg-red-200 w-full max-w-[80px]"></div>
                        <span className="mx-3 text-xs font-medium text-red-500 bg-red-50 px-3 py-1.5 rounded-full border border-red-100 shadow-sm">
                            여기까지 읽으셨습니다
                        </span>
                        <div className="h-[1px] bg-red-200 w-full max-w-[80px]"></div>
                    </div>
                )}

                {messages.map((msg, index) => {
                    const isMyMessage = Number(msg.senderId) === Number(currentUserId);
                    const profileImage = msg.senderProfileImageUrl || msg.profileImage || msg.senderProfileImage || msg.userProfileImage || null;

                    let showDivider = false;
                    if (!showGhostDivider && index > 0 && String(messages[index - 1].chatMessageId) === String(lastReadMessageId)) {
                        showDivider = true;
                    }

                    return (
                        <React.Fragment key={msg.chatMessageId || index}>
                            {showDivider && (
                                <div ref={unreadDividerRef} style={dividerStyle} className="flex items-center justify-center animate-fade-in-up">
                                    <div className="h-[1px] bg-red-200 w-full max-w-[80px]"></div>
                                    <span className="mx-3 text-xs font-medium text-red-500 bg-red-50 px-3 py-1.5 rounded-full border border-red-100 shadow-sm">
                                        여기까지 읽으셨습니다
                                    </span>
                                    <div className="h-[1px] bg-red-200 w-full max-w-[80px]"></div>
                                </div>
                            )}

                            <div className={`flex w-full ${isMyMessage ? 'justify-end' : 'justify-start'}`}>
                                {!isMyMessage && (
                                    <div className="w-10 h-10 rounded-full bg-gray-200 mr-3 overflow-hidden flex-shrink-0 mt-1">
                                        {profileImage ? (
                                            <img src={profileImage} alt="profile" className="w-full h-full object-cover" onError={(e) => e.target.style.display = 'none'} />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-white bg-gray-400 text-xs font-bold">
                                                {msg.senderNickname ? msg.senderNickname[0] : 'U'}
                                            </div>
                                        )}
                                    </div>
                                )}
                                <div className={`max-w-[70%] flex flex-col ${isMyMessage ? 'items-end' : 'items-start'}`}>
                                    {!isMyMessage && <span className="text-xs text-gray-500 mb-1 ml-1 font-medium">{msg.senderNickname || '알 수 없음'}</span>}
                                    <div className={`px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-sm ${isMyMessage ? 'bg-[#6B46C1] text-white rounded-2xl rounded-tr-none' : 'bg-[#F3F4F6] text-gray-800 rounded-2xl rounded-tl-none'}`}>
                                        {msg.content}
                                    </div>
                                    <span className="text-[10px] text-gray-400 mt-1 mx-1">{formatMessageTime(msg.createdAt)}</span>
                                </div>
                            </div>
                        </React.Fragment>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            <div className="p-4 bg-white border-t border-gray-100">
                <div className="relative flex items-end gap-2 bg-[#F3F4F6] rounded-2xl p-2 px-4 shadow-inner">
                    <textarea
                        ref={textareaRef}
                        value={inputText}
                        onChange={handleInput}
                        onKeyDown={handleKeyDown}
                        placeholder="메시지를 입력하세요..."
                        className="w-full bg-transparent border-none outline-none resize-none py-3 text-sm max-h-[120px] overflow-y-auto custom-scrollbar"
                        rows={1}
                        style={{ minHeight: '44px' }}
                    />
                    <button onClick={handleSend} className={`p-2.5 rounded-full transition-all mb-1 transform active:scale-95 ${inputText.trim() ? 'bg-[#6B46C1] text-white hover:bg-[#553C9A] shadow-md' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`} disabled={!inputText.trim()}>
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 translate-x-0.5 -translate-y-0.5"><path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" /></svg>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ChatWindow;
