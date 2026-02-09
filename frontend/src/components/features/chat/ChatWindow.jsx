
import React, { useEffect, useRef, useState } from 'react';
import { formatMessageTime } from '../../../utils/dateUtils';
import { useChatScroll } from '../../../hooks/useChatScroll';
import baekguLoading from '../../../assets/images/baekgu_loading.svg';

const ChatWindow = ({
    activeRoom,
    messages,
    currentUserId,
    onSendMessage,
    onLeaveRoom,
    firstUnreadMessageId,
    onReadUpdate,
    onLoadOlderMessages,
}) => {
    const [inputText, setInputText] = useState('');
    const messagesEndRef = useRef(null);
    const textareaRef = useRef(null);
    const unreadDividerRef = useRef(null);

    // Custom Hook으로 스크롤 로직 분리
    const {
        scrollContainerRef,
        handleScroll,
        isLoadingOld,
        hasMore,
        scrollToBottom,
    } = useChatScroll({
        messages,
        activeRoom,
        onLoadOlderMessages,
        currentUserId,
        unreadDividerRef,
        messagesEndRef,
        onReadUpdate, // Hook 내부로 전달하여 캡슐화
        hasUnread: !!firstUnreadMessageId, // '여기까지 읽음' 기준 메시지가 존재하면 읽지 않은 메시지 존재
    });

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
            <div className="flex-1 flex flex-col bg-white">
                {/* 비어있을 때도 헤더 높이와 선을 유지하여 사이드바와 대칭 맞춤 */}
                <div className="h-[64px] px-6 border-b border-gray-200 bg-white invisible shrink-0"></div>
                <div className="flex-1 flex items-center justify-center text-gray-400 p-8">
                    <div className="flex flex-col items-center">
                        <div className="relative mb-6">
                            <img
                                src={baekguLoading}
                                className="w-20 h-20 relative z-10 grayscale opacity-30"
                                alt="loading"
                            />
                        </div>
                        <p className="text-gray-300 font-medium tracking-tight">채팅방을 선택하여 대화를 시작해보세요.</p>
                    </div>
                </div>
            </div>
        );
    }

    const jobPosting = activeRoom.jobPostingDto || {};

    const dividerStyle = {
        margin: '1.5rem 0',
    };

    return (
        <div className="flex-1 flex flex-col bg-white h-full relative">
            <div className="h-[64px] px-6 border-b border-gray-200 flex justify-between items-center bg-white z-10">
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
                    className="flex items-center gap-1.5 text-gray-400 hover:text-red-500 transition-colors text-sm font-medium"
                >
                    <span>채팅 나가기</span>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
                    </svg>
                </button>
            </div>

            <div
                ref={scrollContainerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto px-6 pt-6 pb-2 bg-white light-scrollbar flex flex-col gap-3"
            >
                {isLoadingOld && hasMore && (
                    <div className="flex justify-center py-2">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-500"></div>
                    </div>
                )}

                {messages.map((msg, index) => {
                    const isMyMessage = Number(msg.senderId) === Number(currentUserId);
                    const profileImage = msg.senderProfileImageUrl || msg.profileImage || msg.senderProfileImage || msg.userProfileImage || null;

                    // Unread Divider Logic: Show BEFORE the first unread message
                    let showDivider = false;
                    if (firstUnreadMessageId && String(msg.chatMessageId) === String(firstUnreadMessageId)) {
                        showDivider = true;
                    }

                    return (
                        <React.Fragment key={msg.chatMessageId || index}>
                            {showDivider && (
                                <div ref={unreadDividerRef} style={dividerStyle} className="flex items-center justify-center animate-fade-in-up px-4">
                                    <div className="h-[1px] bg-gray-300 flex-1"></div>
                                    <span className="mx-4 text-[11px] font-semibold text-gray-400 whitespace-nowrap uppercase tracking-wider">
                                        여기까지 읽으셨습니다
                                    </span>
                                    <div className="h-[1px] bg-gray-300 flex-1"></div>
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
                                    <div className={`px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-sm ${isMyMessage ? 'bg-[#9FAA7C] text-white rounded-2xl rounded-tr-none' : 'bg-[#F3F4F6] text-gray-800 rounded-2xl rounded-tl-none'}`}>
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
                <div className="relative flex items-center gap-2 bg-[#F3F4F6] rounded-2xl p-1.5 px-4 shadow-inner">
                    <textarea
                        ref={textareaRef}
                        value={inputText}
                        onChange={handleInput}
                        onKeyDown={handleKeyDown}
                        placeholder="메시지를 입력하세요."
                        className="w-full bg-transparent border-none outline-none resize-none py-2 text-sm max-h-[120px] overflow-y-auto light-scrollbar"
                        rows={1}
                        style={{ minHeight: '38px' }}
                    />
                    <button onClick={handleSend} className={`p-2 rounded-full transition-all transform active:scale-95 ${inputText.trim() ? 'bg-[#9FAA7C] text-white hover:bg-[#8F996F] shadow-md' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`} disabled={!inputText.trim()}>
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 translate-x-0.5"><path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" /></svg>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ChatWindow;
