package ssafy.project.baekgu.job.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.LocalDateTime;
import ssafy.project.baekgu.job.entity.CareerType;
import ssafy.project.baekgu.job.entity.CompanyType;
import ssafy.project.baekgu.job.entity.EmploymentType;
import ssafy.project.baekgu.job.entity.JobPosting;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record JobPostingResponseDto(Long postingId,
                                    String companyName,
                                    String companyImage,
                                    String jobTitle,
                                    String recruitTitle,
                                    CompanyType companyType,
                                    CareerType careerType,
                                    String careerSiteUrl,
                                    String recruitImage,
                                    EmploymentType employmentType,
                                    LocalDateTime startDate,
                                    LocalDateTime endDate,
                                    String companyAnalysis,
                                    Long viewCount,
                                    Long bookmarkCount,
                                    boolean isBookmarked,
                                    boolean isChatJoined,
                                    String recentTrend,
                                    @JsonInclude(JsonInclude.Include.ALWAYS)
                                    Long myCoverLetterId
                                    ) {
    public static JobPostingResponseDto from(JobPosting jobPosting, Long bookmarkCount, boolean isBookmarked, boolean isChatJoined, Long myCoverLetterId) {
        return new JobPostingResponseDto(
            jobPosting.getId(),
            jobPosting.getCompanyName(),
            jobPosting.getCompanyImage(),
            jobPosting.getJobRole(),
            jobPosting.getRecruitTitle(),
            jobPosting.getCompanyType(),
            jobPosting.getCareerType(),
            jobPosting.getCareerSiteUrl(),
            jobPosting.getRecruitImage(),
            jobPosting.getEmploymentType(),
            jobPosting.getEmploymentStartDate(),
            jobPosting.getEmploymentEndDate(),
            jobPosting.getCompanyAnalysis(),
            jobPosting.getViewCount(),
            bookmarkCount,
            isBookmarked,
            isChatJoined,
            jobPosting.getRecentTrend(),
            myCoverLetterId
        );
    }
}
