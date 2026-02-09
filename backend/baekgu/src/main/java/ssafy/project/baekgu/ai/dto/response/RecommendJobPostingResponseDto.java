package ssafy.project.baekgu.ai.dto.response;

import lombok.Builder;
import ssafy.project.baekgu.job.entity.*;

import java.time.LocalDateTime;

@Builder
public record RecommendJobPostingResponseDto(
        Long jobPostingId,
        String companyName,
        String companyImage,
        String recruitTitle,
        String jobTitle,
        CompanyType companyType,
        CareerType careerType,
        EmploymentType employmentType,
        LocalDateTime employmentStartDate,
        LocalDateTime employmentEndDate,
        Boolean isBookmarked,
        Long viewCount,
        Long score
) {
    // 추천 로직이 작동했을 때 (RecommendationReason 엔티티 기반)
    public static RecommendJobPostingResponseDto of(RecommendationReason reason, boolean isBookmarked) {
        JobPosting job = reason.getJobPosting();
        return RecommendJobPostingResponseDto.builder()
                .jobPostingId(job.getId())
                .companyName(job.getCompanyName())
                .companyImage(job.getCompanyImage())
                .recruitTitle(job.getRecruitTitle())
                .jobTitle(job.getJobRole()) // jobRole을 jobTitle로 매핑
                .companyType(job.getCompanyType())
                .careerType(job.getCareerType())
                .employmentType(job.getEmploymentType())
                .employmentStartDate(job.getEmploymentStartDate())
                .employmentEndDate(job.getEmploymentEndDate())
                .isBookmarked(isBookmarked)
                .viewCount(job.getViewCount())
                .score(reason.getScore())
                .build();
    }

    // 일반 공고 리스트일 때 (JobPosting 엔티티 기반)
    public static RecommendJobPostingResponseDto of(JobPosting job, boolean isBookmarked) {
        return RecommendJobPostingResponseDto.builder()
                .jobPostingId(job.getId())
                .companyName(job.getCompanyName())
                .companyImage(job.getCompanyImage())
                .recruitTitle(job.getRecruitTitle())
                .jobTitle(job.getJobRole())
                .companyType(job.getCompanyType())
                .careerType(job.getCareerType())
                .employmentType(job.getEmploymentType())
                .employmentStartDate(job.getEmploymentStartDate())
                .employmentEndDate(job.getEmploymentEndDate())
                .isBookmarked(isBookmarked)
                .viewCount(job.getViewCount())
                .build();
    }
}