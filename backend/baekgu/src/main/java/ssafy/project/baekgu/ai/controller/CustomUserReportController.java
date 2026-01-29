package ssafy.project.baekgu.ai.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import ssafy.project.baekgu.ai.dto.request.MultiAnalysisRequestDto;
import ssafy.project.baekgu.ai.dto.response.CustomUserReportListResponseDto;
import ssafy.project.baekgu.ai.dto.response.RecommendJobPostingListResponseDto;
import ssafy.project.baekgu.ai.service.CustomUserReportService;
import ssafy.project.baekgu.auth.security.CustomUserDetails;
import ssafy.project.baekgu.common.advice.SuccessResponse;
import ssafy.project.baekgu.job.dto.response.BookmarkListPageResponseDto;
import ssafy.project.baekgu.user.entity.UserRole;

@RestController
@RequestMapping("/api/v1/ai/recommendations")
@RequiredArgsConstructor
public class CustomUserReportController {

    private final CustomUserReportService customUserReportService;

    // SLACK API MONITORING 대상
    @GetMapping("/reports/job-postings")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse recommendJobPosting(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @RequestParam(value = "reportId", required = false) Long reportId,
            @PageableDefault(size = 10) Pageable pageable
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        RecommendJobPostingListResponseDto responseDto = customUserReportService.getRecommendedJobPostings(userId, reportId, pageable);
        return SuccessResponse.success("맞춤 공고 조회 성공", responseDto);
    }

    // SLACK API MONITORING 대상
    @PostMapping("/reports/analysis")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public SuccessResponse startAnalysis(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @RequestBody @Valid MultiAnalysisRequestDto requestDto
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        customUserReportService.triggerAnalysis(userId, requestDto);
        return SuccessResponse.success("분석 요청이 성공적으로 접수되었습니다.", null);
    }

    @GetMapping("/reports")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse customUserReportList(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @PageableDefault(size = 5, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        CustomUserReportListResponseDto customUserReportListResponseDto = customUserReportService.getCustomUserReportList(userId, pageable);
        return SuccessResponse.success("맞춤 공고 리포트 리스트 조회 성공", customUserReportListResponseDto);
    }


}
