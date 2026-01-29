package ssafy.project.baekgu.chat.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import ssafy.project.baekgu.chat.entity.ChatMessage;

@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@ToString
public class ChatMessageSendRequestDto {

    @NotNull(message = "submissionId is required")
    private Long chatRoomId;

    @NotBlank(message = "content is required")
    private String content;
}
