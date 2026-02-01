package ssafy.project.baekgu.coverLetter.dto.response;

import java.util.List;

public record AnswerVersionListResponseDto(
    List<AnswerVersionResponseDto> answerVersions
) {
    public static AnswerVersionListResponseDto from(
        List<AnswerVersionResponseDto> answerVersions
    ) {
        return new AnswerVersionListResponseDto(answerVersions);
    }
}
