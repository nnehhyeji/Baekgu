package ssafy.project.baekgu.chat.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import ssafy.project.baekgu.chat.dto.request.ChatMessageSendRequestDto;
import ssafy.project.baekgu.chat.dto.response.ChatMessageResponseDto;
import ssafy.project.baekgu.chat.service.ChatMessageService;

import ssafy.project.baekgu.chat.service.ChatService;
import lombok.extern.slf4j.Slf4j;
import java.util.Map;

@Slf4j
@Controller
@RequiredArgsConstructor
public class ChatMessageWsController {

    private final ChatMessageService chatMessageService;
    private final ChatService chatService;
    private final SimpMessagingTemplate messagingTemplate;

    @MessageMapping("/chat/message")
    public void sendMessage(
            @Payload ChatMessageSendRequestDto req,
            @Header("simpSessionAttributes") Map<String, Object> sessionAttrs
            ) {

        Long userId = (Long) sessionAttrs.get("userId");
        if (userId == null) return; // interceptor가 보통 막지만 방어

        ChatMessageResponseDto chatMessageResponseDto = chatMessageService.sendMessage(userId, req);

        // 구독자에게 broadcast: /topic/chat/room/{chatRoomId}
        messagingTemplate.convertAndSend("/topic/chat/room/" + chatMessageResponseDto.chatRoomId(),
            chatMessageResponseDto);
    }

    @MessageMapping("/chat/read")
    public void markRead(
            @Payload ssafy.project.baekgu.chat.dto.request.ChatReadRequestDto req,
            @Header("simpSessionAttributes") Map<String, Object> sessionAttrs
    ) {
        Long userId = (Long) sessionAttrs.get("userId");
        if (userId == null) {
            log.warn("WS markRead failed: userId is null. sessionAttrs={}", sessionAttrs);
            return;
        }

        chatService.markRead(userId, req.chatRoomId());
    }


}
