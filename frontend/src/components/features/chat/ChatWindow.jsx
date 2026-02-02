import React, { useEffect, useRef, useState } from 'react';
import { formatMessageTime } from '../../../utils/dateUtils';

const ChatWindow = ({ activeRoom, messages, currentUserId, onSendMessage, onLeaveRoom }) => {
    const [inputText, setInputText] = useState('');
    const messagesEndRef = useRef(null);
    const textareaRef = useRef(null);

    // 스크롤 하단 고정
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = () => {
        if (!inputText.trim()) return;
        onSendMessage(inputText);
        setInputText('');
        // 높이 초기화
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleInput = (e) => {
        setInputText(e.target.value);
        // 자동 높이 조절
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

    return (
        <div className="flex-1 flex flex-col bg-white h-full relative">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white z-10 shadow-sm">
                <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                        <h2 className="text-lg font-bold text-gray-800">
                            {jobPosting.companyName}
                        </h2>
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

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 bg-white custom-scrollbar flex flex-col gap-3">
                {messages.map((msg, index) => {
                    // senderId 타입 체크 (String으로 변환하여 비교)
                    const isMyMessage = String(msg.senderId) === String(currentUserId);

                    // 사용자 피드백 반영: 프로필 이미지 URL 필드 유연성 확보 (Fallback 로직 강화)
                    // 백엔드 응답 구조 변화에 대비하여 여러 필드명을 순차적으로 확인합니다.
                    const getProfileImage = (message) => {
                        return message.senderProfileImageUrl ||
                            message.profileImage ||
                            message.senderProfileImage ||
                            message.userProfileImage || // 추가적인 가능성 대비
                            null;
                    };

                    const profileImage = getProfileImage(msg);

                    // 디버깅 로그 (첫 메시지만)
                    if (index === 0) {
                        console.log('[Chat] Message senderId:', msg.senderId, typeof msg.senderId);
                        console.log('[Chat] Current userId:', currentUserId, typeof currentUserId);
                        console.log('[Chat] Is my message?:', isMyMessage);
                        console.log('[Chat] Profile Image:', profileImage);
                    }

                    return (
                        <div key={msg.chatMessageId ? `msg-${msg.chatMessageId}` : `temp-${index}-${msg.createdAt || Date.now()}`} className={`flex w-full ${isMyMessage ? 'justify-end' : 'justify-start'}`}>
                            {/* 상대방 프로필 */}
                            {!isMyMessage && (
                                <div className="w-10 h-10 rounded-full bg-gray-200 mr-3 overflow-hidden flex-shrink-0 mt-1">
                                    {profileImage ? (
                                        <img
                                            src={profileImage}
                                            alt="profile"
                                            className="w-full h-full object-cover"
                                            onError={(e) => e.target.style.display = 'none'}
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-white bg-gray-400 text-xs font-bold">
                                            {msg.senderNickname ? msg.senderNickname[0] : 'U'}
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className={`max-w-[70%] flex flex-col ${isMyMessage ? 'items-end' : 'items-start'}`}>
                                {/* 이름 (상대방일 때만) */}
                                {!isMyMessage && (
                                    <span className="text-xs text-gray-500 mb-1 ml-1 font-medium">{msg.senderNickname || '알 수 없음'}</span>
                                )}

                                <div className={`px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-sm
                                     ${isMyMessage
                                        // 내 메시지: 짙은 회색/보라색 계열 (참고 이미지) -> 보라색 배경 사용
                                        ? 'bg-[#6B46C1] text-white rounded-2xl rounded-tr-none'
                                        // 상대 메시지: 연한 회색 배경
                                        : 'bg-[#F3F4F6] text-gray-800 rounded-2xl rounded-tl-none'
                                    }
                                 `}>
                                    {msg.content}
                                </div>
                                <span className="text-[10px] text-gray-400 mt-1 mx-1">
                                    {formatMessageTime(msg.createdAt)}
                                </span>
                            </div>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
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
                    <button
                        onClick={handleSend}
                        className={`p-2.5 rounded-full transition-all mb-1 transform active:scale-95
                            ${inputText.trim() ? 'bg-[#6B46C1] text-white hover:bg-[#553C9A] shadow-md' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}
                        `}
                        disabled={!inputText.trim()}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 translate-x-0.5 -translate-y-0.5">
                            <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ChatWindow;
