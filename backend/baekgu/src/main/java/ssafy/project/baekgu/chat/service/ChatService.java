package ssafy.project.baekgu.chat.service;

import ssafy.project.baekgu.chat.dto.response.ChatRoomListResponseDto;

public interface ChatService {

    void joinChatRoom(Long userId, Long jobPostingId);

    void leaveChatRoom(Long userId, Long chatRoomId);

    ChatRoomListResponseDto getChatRooms(Long userId);

    void markRead(Long userId, Long chatRoomId);
}
