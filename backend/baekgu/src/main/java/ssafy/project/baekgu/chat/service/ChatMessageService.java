package ssafy.project.baekgu.chat.service;

import ssafy.project.baekgu.chat.dto.request.ChatMessageSendRequestDto;
import ssafy.project.baekgu.chat.dto.response.ChatMessageListReaponseDto;
import ssafy.project.baekgu.chat.dto.response.ChatMessageResponseDto;

public interface ChatMessageService {
    ChatMessageResponseDto sendMessage(Long userId, ChatMessageSendRequestDto req);

    ChatMessageListReaponseDto getChatMessages(Long cursor, Long jobPostingId);
}
