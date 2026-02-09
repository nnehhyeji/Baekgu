package ssafy.project.baekgu.coverLetter.dto.response;

public record QuestionDetailResponseDto(
    Long questionId,
    Long questionNumber,
    String questionText,
    Long maxChars
) {


}
