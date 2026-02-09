package ssafy.project.baekgu.coverLetter.dto.response;


import ssafy.project.baekgu.coverLetter.entity.CoverLetterStatus;

public record CoverLetterStatusUpdateResponseDto(
    String status
) {

    public static CoverLetterStatusUpdateResponseDto from(CoverLetterStatus status) {
        return new CoverLetterStatusUpdateResponseDto(status.name());
    }
}
