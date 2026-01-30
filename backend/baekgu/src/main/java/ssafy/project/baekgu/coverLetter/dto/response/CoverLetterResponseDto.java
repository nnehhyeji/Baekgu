package ssafy.project.baekgu.coverLetter.dto.response;

import java.time.LocalDateTime;
import ssafy.project.baekgu.job.dto.response.SimpleJobPostingResponseDto;

public record CoverLetterResponseDto(
    Long coverLetterId,
    String name,
    LocalDateTime createdAt,
    LocalDateTime modifiedAt,
    String status,
    SimpleJobPostingResponseDto jobPosting
) {

}
