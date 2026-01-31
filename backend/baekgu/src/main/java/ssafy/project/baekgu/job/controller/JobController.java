package ssafy.project.baekgu.job.controller;

import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import ssafy.project.baekgu.auth.security.CustomUserDetails;
import ssafy.project.baekgu.common.advice.SuccessResponse;
import ssafy.project.baekgu.job.dto.condition.JobPostingSearchCond;
import ssafy.project.baekgu.job.dto.response.JobPostingListResponseDto;
import ssafy.project.baekgu.job.dto.response.JobPostingResponseDto;
import ssafy.project.baekgu.job.dto.response.RecommendationReasonResponseDto;
import ssafy.project.baekgu.job.entity.CareerType;
import ssafy.project.baekgu.job.entity.CompanyType;
import ssafy.project.baekgu.job.entity.EmploymentType;
import ssafy.project.baekgu.job.service.JobService;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/job-postings")
public class JobController {

    private final JobService jobService;

    @ResponseStatus(HttpStatus.OK)
    @GetMapping("/{jobPostingId}")
    public SuccessResponse getJobPostingDetail(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @PathVariable("jobPostingId") Long jobPostingId
        ) {

        Long userId = customUserDetails != null ? customUserDetails.getUserId() : null;

        JobPostingResponseDto jobPostingResponseDto = jobService.getJobPostingDetail(
            userId, jobPostingId);

        return new SuccessResponse("공고 상세 정보 조회를 성공했습니다.", jobPostingResponseDto);
    }

    @ResponseStatus(HttpStatus.OK)
    @GetMapping("/search")
    public SuccessResponse searchJobPosting(
        @AuthenticationPrincipal CustomUserDetails customUserDetails,
        @RequestParam(name = "keyword", required = false) String keyword,
        @RequestParam(name = "employmentType", required = false) EmploymentType employmentType,
        @RequestParam(name = "companyType", required = false) CompanyType companyType,
        @RequestParam(name = "careerType", required = false) CareerType careerType,
        @RequestParam(name = "excludeEndDate", defaultValue = "true") boolean excludeEndDate
    ) {

        Long userId = customUserDetails != null ? customUserDetails.getUserId() : null;

        JobPostingSearchCond jobPostingSearchCond = new JobPostingSearchCond(
            keyword, employmentType, companyType, careerType, excludeEndDate
        );

        JobPostingListResponseDto jobPostingListResponseDto = jobService.searchJobPosting(userId, jobPostingSearchCond);

        return new SuccessResponse("공고 검색을 성공했습니다.", jobPostingListResponseDto);
    }

    @ResponseStatus(HttpStatus.OK)
    @GetMapping("/{jobPostingId}/reason")
    public SuccessResponse getRecommendationReason(
        @AuthenticationPrincipal CustomUserDetails customUserDetails,
        @PathVariable("jobPostingId") Long jobPostingId
    ) {
        RecommendationReasonResponseDto recommendationReasonResponseDto = jobService.getRecommendationReason(
            customUserDetails.getUserId(), jobPostingId);

        return new SuccessResponse("공고 추천 이유 조회를 성공했습니다.", recommendationReasonResponseDto);
    }

}
