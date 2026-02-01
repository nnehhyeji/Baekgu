package ssafy.project.baekgu.coverLetter.dto.response;

import java.time.LocalDateTime;
import java.util.List;

public record AnswerVersionDetailResponseDto(
    QuestionDetailResponseDto question,
    Long repoId,
    String repoFullName,
    Long versionName,
    String content,
    List<String> appealPoint,
    Long currentChars,
    LocalDateTime createdAt,
    LocalDateTime modifiedAt
) {
    public static AnswerVersionDetailResponseDto from(
        QuestionDetailResponseDto question,
        Long repoId,
        String repoFullName,
        Long versionName,
        String content,
        List<String> appealPoint,
        Long currentChars,
        LocalDateTime createdAt,
        LocalDateTime modifiedAt
    ) {
        return new AnswerVersionDetailResponseDto(
            question,
            repoId,
            repoFullName,
            versionName,
            content,
            appealPoint,
            currentChars,
            createdAt,
            modifiedAt
        );
    }

}
