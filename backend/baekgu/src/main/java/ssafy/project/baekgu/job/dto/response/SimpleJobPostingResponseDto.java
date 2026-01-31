package ssafy.project.baekgu.job.dto.response;

import java.time.LocalDateTime;
import java.util.List;
import ssafy.project.baekgu.job.entity.JobPosting;

public record SimpleJobPostingResponseDto(
    Long jobPostingId,
    String companyName,
    String jobRole,
    LocalDateTime endDate,
    List<Long> questionIds
) {
    public static SimpleJobPostingResponseDto from(JobPosting jobPosting, List<Long> questionIds) {
        return new SimpleJobPostingResponseDto(
            jobPosting.getId(),
            jobPosting.getCompanyName(),
            jobPosting.getJobRole(),
            jobPosting.getEmploymentEndDate(),
            questionIds
        );
    }
}
