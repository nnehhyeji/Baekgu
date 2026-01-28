package ssafy.project.baekgu.chat.service;

import ssafy.project.baekgu.chat.dto.request.ChatMessageSendRequestDto;
import ssafy.project.baekgu.chat.dto.response.ChatMessageSendResponseDto;

public interface ChatService {

    void joinChatRoom(Long userId, Long jobPostingId);

    void leaveChatRoom(Long userId, Long chatRoomId);
}
