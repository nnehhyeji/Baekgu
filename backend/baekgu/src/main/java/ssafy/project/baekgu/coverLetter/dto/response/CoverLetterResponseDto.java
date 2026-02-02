package ssafy.project.baekgu.coverLetter.dto.response;

import java.time.LocalDateTime;
import java.util.List;
import ssafy.project.baekgu.coverLetter.entity.CoverLetter;
import ssafy.project.baekgu.job.dto.response.SimpleJobPostingResponseDto;

public record CoverLetterResponseDto(
    Long coverLetterId,
    String name,
    LocalDateTime createdAt,
    LocalDateTime modifiedAt,
    String status,
    SimpleJobPostingResponseDto jobPosting,
    List<Long> questionIds
) {
    public static CoverLetterResponseDto from(CoverLetter coverLetter) {
        return from(coverLetter, List.of());
    }

    public static CoverLetterResponseDto from(CoverLetter coverLetter, List<Long> questionIds) {
        return new CoverLetterResponseDto(
            coverLetter.getId(),
            coverLetter.getCoverLetterName(),
            coverLetter.getJobPostingCreatedAt(),
            coverLetter.getJobPostingModifiedAt(),
            coverLetter.getCoverLetterStatus().toString(),
            SimpleJobPostingResponseDto.from(coverLetter.getJobPosting()),
            questionIds
        );
    }
}
