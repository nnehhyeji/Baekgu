package ssafy.project.baekgu.chat.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import ssafy.project.baekgu.chat.entity.ChatMessage;

import java.time.LocalDateTime;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ChatMessageSendResponseDto(
        Long chatMessageId,
        Long chatRoomId,
        String content,
        String senderNickname,
        String profileImage,
        LocalDateTime createdAt
) {
    public static ChatMessageSendResponseDto from(ChatMessage message, Long chatRoomId) {
        return new ChatMessageSendResponseDto(
                message.getId(),
                chatRoomId,
                message.getContent(),
                message.getSender().getNickname(),
                message.getSender().getProfileImage(),
                message.getCreatedAt()
        );
    }
}
