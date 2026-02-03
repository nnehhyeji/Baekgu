package ssafy.project.baekgu.coverLetter.dto.response;

import java.util.List;
import ssafy.project.baekgu.coverLetter.entity.CoverLetterQuestion;

public record PythonAiResponseDto(
    String company,
    String question,
    List<String> keywords,
    String content,
    int charCount,
    long maxLimit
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
