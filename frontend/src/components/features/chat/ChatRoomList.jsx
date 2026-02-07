import React from 'react';
import { formatChatDate } from '../../../utils/dateUtils';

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
            <div className="h-[64px] px-6 border-b border-gray-200 flex items-center">
                <h2 className="text-lg font-bold text-gray-800">참여 중인 채팅방 ({rooms.length})</h2>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                {rooms.map((room) => {
                    // ID 필드명 대응 (chatRoomId, id, roomId)
                    const roomId = room.chatRoomId || room.id || room.roomId;
                    const isActive = roomId === activeRoomId;
                    const jobPosting = room.jobPostingDto || {};
                    const lastMessage = room.lastMessageDto || {};

                    return (
                        <div
                            key={roomId}
                            onClick={() => onSelectRoom(room)}
                            className={`p-4 cursor-pointer transition-all flex items-center gap-3 border-b border-gray-50 relative ${isActive
                                ? 'bg-[#F8FAED] hover:bg-[#F1F5E0]'
                                : 'hover:bg-gray-50'
                                }`}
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
                                            {formatChatDate(lastMessage.createAt)}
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

export default ChatRoomList;


