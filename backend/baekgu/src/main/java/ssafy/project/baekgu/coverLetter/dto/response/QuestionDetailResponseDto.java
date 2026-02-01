package ssafy.project.baekgu.coverLetter.dto.response;

import ssafy.project.baekgu.coverLetter.entity.CoverLetterQuestion;

public record QuestionDetailResponseDto(
    Long questionId,
    Long questionNumber,
    String questionText,
    Long maxChars
) {

    public static QuestionDetailResponseDto from(CoverLetterQuestion question) {
        return new QuestionDetailResponseDto(
            question.getId(),
            question.getQuestionNumber(),
            question.getQuestionText(),
            question.getMaxChars()
        );
    }
}
