package ssafy.project.baekgu.coverLetter.dto.response;

import java.time.LocalDateTime;
import java.util.List;
import ssafy.project.baekgu.coverLetter.entity.CoverLetterQuestion;
import ssafy.project.baekgu.coverLetter.entity.PostingQuestionVersion;

public record CoverLetterAiResponseDto(

    QuestionResponseDto question,

    Long repoId,
    String repoFullName,
    Long versionName,

    String content,

    List<String> appealPoint,

    Long currentChars,

    LocalDateTime createdAt,
    LocalDateTime modifiedAt

) {
    public static CoverLetterAiResponseDto from(CoverLetterQuestion clQuestion, PostingQuestionVersion questionVersion, String repoName) {
        return new CoverLetterAiResponseDto(
            QuestionResponseDto.from(clQuestion),
            questionVersion.getGitRepo(),
            repoName,
            questionVersion.getVersionName(),
            questionVersion.getQuestionContent(),
            questionVersion.getAppealPoints(),
            questionVersion.getCurrentChars(),
            questionVersion.getCreatedAt(),
            questionVersion.getModifiedAt()
        );
    }
}
