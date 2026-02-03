package ssafy.project.baekgu.coverLetter.dto.response;

public record FastApiCoverLetterResponseWrapper(
    String status,
    FastApiCoverLetterFirstResponseDto data
) {}
