package ssafy.project.baekgu.coverLetter.dto.response;

import java.time.LocalDateTime;

public record AnswerContentResponseDto(
    String content,
    Long currentChars,
    LocalDateTime modifiedAt
) {

}
