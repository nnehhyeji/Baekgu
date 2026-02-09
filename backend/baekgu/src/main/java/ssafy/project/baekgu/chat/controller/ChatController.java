package ssafy.project.baekgu.chat.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import ssafy.project.baekgu.auth.security.CustomUserDetails;
import ssafy.project.baekgu.chat.dto.response.ChatMessageListReaponseDto;
import ssafy.project.baekgu.chat.dto.response.ChatRoomListResponseDto;
import ssafy.project.baekgu.chat.service.ChatMessageService;
import ssafy.project.baekgu.chat.service.ChatService;
import ssafy.project.baekgu.common.advice.SuccessResponse;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/chat-rooms")
public class ChatController {

    private final ChatService chatService;
    private final ChatMessageService chatMessageService;

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/{jobPostingId}/join")
    public SuccessResponse joinChatRoom(
        @AuthenticationPrincipal CustomUserDetails customUserDetails,
        @PathVariable("jobPostingId") Long jobPostingId
    ) {

        chatService.joinChatRoom(customUserDetails.getUserId(), jobPostingId);

        return new SuccessResponse("채팅방에 참여에 성공했습니다.", null);
    }

    @ResponseStatus(HttpStatus.OK)
    @PatchMapping("/{chatRoomId}")
    public SuccessResponse leaveChatRoom(
        @AuthenticationPrincipal CustomUserDetails customUserDetails,
        @PathVariable("chatRoomId") Long chatRoomId
    ) {

        chatService.leaveChatRoom(customUserDetails.getUserId(), chatRoomId);

        return new SuccessResponse("채팅방 나가기에 성공했습니다.", null);
    }

    @ResponseStatus(HttpStatus.OK)
    @GetMapping("")
    public SuccessResponse getChatRooms(
        @AuthenticationPrincipal CustomUserDetails customUserDetails
    ) {
        ChatRoomListResponseDto chatRoomListResponseDto = chatService.getChatRooms(customUserDetails.getUserId());

        return new SuccessResponse("채팅방 목록 조회에 성공했습니다.", chatRoomListResponseDto);
    }

    @ResponseStatus(HttpStatus.OK)
    @GetMapping("/{jobPostingId}/messages")
    public SuccessResponse getChatMessages(
        @RequestParam(name = "cursor", required = false) Long cursor,
        @PathVariable("jobPostingId") Long jobPostingId
    ) {

        ChatMessageListReaponseDto chatMessageListReaponseDto =
            chatMessageService.getChatMessages(cursor, jobPostingId);

        return new SuccessResponse("채팅 내역 조회에 성공했습니다.", chatMessageListReaponseDto);
    }
}
