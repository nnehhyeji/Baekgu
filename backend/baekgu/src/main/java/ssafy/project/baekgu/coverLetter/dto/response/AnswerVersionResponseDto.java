package ssafy.project.baekgu.coverLetter.dto.response;

import java.time.LocalDateTime;
import ssafy.project.baekgu.coverLetter.entity.PostingQuestionVersion;

public record AnswerVersionResponseDto(
    Long versionId,
    Long versionName,
    LocalDateTime createdAt,
    LocalDateTime modifiedAt
) {
    public static AnswerVersionResponseDto from(PostingQuestionVersion postingQuestionVersion) {
        return new AnswerVersionResponseDto(
            postingQuestionVersion.getId(),
            postingQuestionVersion.getVersionName(),
            postingQuestionVersion.getCreatedAt(),
            postingQuestionVersion.getModifiedAt()
        );
    }
}
