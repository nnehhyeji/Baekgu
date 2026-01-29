package ssafy.project.baekgu.chat.service;

import java.util.List;
import ssafy.project.baekgu.chat.dto.response.ChatMessageListReaponseDto;
import ssafy.project.baekgu.chat.dto.response.ChatMessageResponseDto;

public interface ChatService {

    void joinChatRoom(Long userId, Long jobPostingId);

    void leaveChatRoom(Long userId, Long chatRoomId);
}
