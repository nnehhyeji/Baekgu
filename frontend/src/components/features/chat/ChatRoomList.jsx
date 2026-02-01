import React from 'react';

const ChatRoomList = ({ rooms, activeRoomId, onSelectRoom }) => {
    if (!rooms || rooms.length === 0) {
        return (
            <div className="w-[300px] border-r border-gray-200 h-full bg-white flex flex-col items-center justify-center text-gray-500 text-sm">
                참여 중인 채팅방이 없습니다.
            </div>
        );
    }

    return (
        <div className="w-[300px] border-r border-gray-200 h-full bg-white flex flex-col">
            <div className="p-4 border-b border-gray-100">
                <h2 className="font-bold text-gray-800">참여 중인 채팅방 ({rooms.length})</h2>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                {rooms.map((room) => {
                    const isActive = room.chatRoomId === activeRoomId;
                    const jobPosting = room.jobPostingDto || {};
                    const lastMessage = room.lastMessageDto || {};

                    return (
                        <div
                            key={room.chatRoomId}
                            onClick={() => onSelectRoom(room.chatRoomId)}
                            className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors flex items-center gap-3 border-b border-gray-50 ${isActive ? 'bg-purple-50 hover:bg-purple-50' : ''}`}
                        >
                            {/* 회사 이미지 또는 기본 아이콘 */}
                            <div className="w-12 h-12 rounded-full bg-gray-200 flex-shrink-0 overflow-hidden flex items-center justify-center">
                                {jobPosting.companyImage ? (
                                    <img src={jobPosting.companyImage} alt={jobPosting.companyName} className="w-full h-full object-cover" />
                                ) : (
                                    <span className="text-gray-400 text-xs">IMG</span>
                                )}
                            </div>

                            <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-baseline mb-1">
                                    <h3 className="font-semibold text-sm text-gray-800 truncate pr-2">
                                        {jobPosting.companyName || '알 수 없는 회사'}
                                    </h3>
                                    {lastMessage.createAt && (
                                        <span className="text-[10px] text-gray-400 flex-shrink-0">
                                            {formatChatTime(lastMessage.createAt)}
                                        </span>
                                    )}
                                </div>
                                <div className="flex justify-between items-center">
                                    <p className="text-xs text-gray-500 truncate">
                                        {lastMessage.content || '대화 내용이 없습니다.'}
                                    </p>
                                    {room.unreadCount > 0 && (
                                        <span className="ml-2 bg-orange-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                                            {room.unreadCount > 99 ? '99+' : room.unreadCount}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

// 시간 포맷팅 헬퍼
function formatChatTime(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();

    // 오늘이면 시간만, 아니면 날짜
    if (date.toDateString() === now.toDateString()) {
        return date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
    }
    return date.toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });
}

export default ChatRoomList;
