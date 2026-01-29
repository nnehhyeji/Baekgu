package ssafy.project.baekgu.chat.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import ssafy.project.baekgu.auth.security.CustomUserDetails;
import ssafy.project.baekgu.chat.service.ChatService;

@Controller
@RequiredArgsConstructor
@RequestMapping("/api/chat-rooms")
public class ChatReadController {

    private final ChatService chatService;

    @PostMapping("/{chatRoomId}/read")
    public void markRead(
        @PathVariable("chatRoomId") Long chatRoomId,
        @AuthenticationPrincipal CustomUserDetails customUserDetails
    ) {
        chatService.markRead(customUserDetails.getUserId(), chatRoomId);
    }
}
