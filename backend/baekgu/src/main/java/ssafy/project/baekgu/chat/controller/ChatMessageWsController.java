package ssafy.project.baekgu.chat.controller;

import java.util.Map;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Controller;
import ssafy.project.baekgu.chat.dto.request.ChatMessageSendRequestDto;
import ssafy.project.baekgu.chat.dto.request.ChatReadRequestDto;
import ssafy.project.baekgu.chat.service.ChatMessageService;
import ssafy.project.baekgu.chat.service.ChatService;

@Slf4j
@Controller
@RequiredArgsConstructor
public class ChatMessageWsController {

    private final ChatMessageService chatMessageService;
    private final ChatService chatService;

    @MessageMapping("/chat/message")
    public void sendMessage(
        @Payload ChatMessageSendRequestDto req,
        @Header("simpSessionAttributes") Map<String, Object> sessionAttrs
    ) {
        Long userId = (Long) sessionAttrs.get("userId");
        if (userId == null) return; // interceptor가 보통 막지만 방어

        // ✅ 저장 + 브로드캐스트는 서비스에서 처리
        chatMessageService.sendMessage(userId, req);
    }

    @MessageMapping("/chat/read")
    public void markRead(
        @Payload ChatReadRequestDto req,
        @Header("simpSessionAttributes") Map<String, Object> sessionAttrs
    ) {
        Long userId = (Long) sessionAttrs.get("userId");
        if (userId == null) return;

        chatService.markRead(userId, req.chatRoomId()); // ✅ markRead 내에서 WS 이벤트 발행(이미 너 코드가 함)
    }
}
