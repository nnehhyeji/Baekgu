package ssafy.project.baekgu.job.dto.response;

import lombok.Builder;
import ssafy.project.baekgu.job.entity.CareerType;
import ssafy.project.baekgu.job.entity.CompanyType;
import ssafy.project.baekgu.job.entity.EmploymentType;

import java.time.LocalDateTime;

@Builder
public record BookmarkDetailResponseDto(
        Long jobPostingId,
        String companyName,
        String companyImage,
        CompanyType companyType,
        CareerType careerType,
        String recruitTitle,
        String jobTitle,
        EmploymentType employmentType,
        LocalDateTime employmentStartDate,
        LocalDateTime employmentEndDate
) {
}
