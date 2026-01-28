package ssafy.project.baekgu.chat.service;

import ssafy.project.baekgu.chat.dto.request.ChatMessageSendRequestDto;
import ssafy.project.baekgu.chat.dto.response.ChatMessageSendResponseDto;

public interface ChatMessageService {
    ChatMessageSendResponseDto sendMessage(Long userId, ChatMessageSendRequestDto req);
}
