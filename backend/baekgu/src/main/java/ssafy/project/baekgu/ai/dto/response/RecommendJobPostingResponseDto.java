package ssafy.project.baekgu.ai.dto.response;

import lombok.Builder;
import ssafy.project.baekgu.job.entity.EmploymentType;

import java.time.LocalDateTime;

@Builder
public record RecommendJobPostingResponseDto(
        Long jobPostingId,
        String companyName,
        String companyImage,
        String recruitTitle,
        String jobTitle,
        EmploymentType employmentType,
        LocalDateTime employmentStartDate,
        LocalDateTime employmentEndDate,
        Boolean isBookmarked
) {
}
