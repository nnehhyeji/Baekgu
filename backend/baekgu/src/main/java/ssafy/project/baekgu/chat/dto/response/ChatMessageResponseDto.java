package ssafy.project.baekgu.chat.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import ssafy.project.baekgu.chat.entity.ChatMessage;

import java.time.LocalDateTime;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ChatMessageResponseDto(
        Long chatMessageId,
        Long chatRoomId,
        Long senderId,
        String content,
        String senderNickname,
        String profileImage,
        LocalDateTime createdAt
) {
    public static ChatMessageResponseDto from(ChatMessage message, Long chatRoomId) {
        return new ChatMessageResponseDto(
                message.getId(),
                chatRoomId,
                message.getSender().getId(),
                message.getContent(),
                message.getSender().getNickname(),
                message.getSender().getProfileImage(),
                message.getCreatedAt()
        );
    }
}
