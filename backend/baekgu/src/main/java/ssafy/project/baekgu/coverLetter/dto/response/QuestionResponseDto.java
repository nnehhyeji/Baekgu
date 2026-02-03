package ssafy.project.baekgu.coverLetter.dto.response;

import ssafy.project.baekgu.coverLetter.entity.CoverLetterQuestion;

public record QuestionResponseDto(
    Long questionId,
    Long questionNumber,
    String questionText,
    Long maxChars
) {
    public static QuestionResponseDto from(CoverLetterQuestion clQuestion) {
        return new QuestionResponseDto(
            clQuestion.getId(),
            clQuestion.getQuestionNumber(),
            clQuestion.getQuestionText(),
            clQuestion.getMaxChars()
        );
    }
}
