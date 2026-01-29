package ssafy.project.baekgu.chat.dto.response;

import java.time.LocalDateTime;

public record LastMessageDto(
    Long messageId,
    String content,
    LocalDateTime createAt
) {

}
