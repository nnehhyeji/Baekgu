package ssafy.project.baekgu.job.dto.response;

import java.time.LocalDateTime;
import java.util.List;
import ssafy.project.baekgu.job.entity.JobPosting;

public record SimpleJobPostingResponseDto(
    Long jobPostingId,
    String companyName,
    String jobRole,
    LocalDateTime endDate
) {
    public static SimpleJobPostingResponseDto from(JobPosting jobPosting) {
        return new SimpleJobPostingResponseDto(
            jobPosting.getId(),
            jobPosting.getCompanyName(),
            jobPosting.getJobRole(),
            jobPosting.getEmploymentEndDate()
        );
    }
}
