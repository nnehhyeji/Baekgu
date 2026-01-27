package ssafy.project.baekgu.job.dto.response;

import lombok.Builder;
import ssafy.project.baekgu.job.entity.EmploymentType;

import java.time.LocalDateTime;

@Builder
public record BookmarkDetailResponseDto(
        Long bookmarkId,
        String companyName,
        String companyImage,
        String recruitTitle,
        String jobTitle,
        EmploymentType employmentType,
        LocalDateTime employmentStartDate,
        LocalDateTime employmentEndDate
) {
}
