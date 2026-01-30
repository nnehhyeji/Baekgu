package ssafy.project.baekgu.job.dto.response;

import java.time.LocalDateTime;
import java.util.List;

public record SimpleJobPostingResponseDto(
    Long jobPostingId,
    String companyName,
    String jobRole,
    LocalDateTime endDate,
    List<Long> questionIds
) {

}
