package ssafy.project.baekgu.ai.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import ssafy.project.baekgu.ai.dto.response.SingleAnalysisDetailResponseDto;
import ssafy.project.baekgu.ai.dto.response.SingleAnalysisSummaryListResponseDto;
import ssafy.project.baekgu.ai.dto.response.SingleAnalysisSummaryResponseDto;
import ssafy.project.baekgu.ai.service.SingleAnalysisService;
import ssafy.project.baekgu.auth.security.CustomUserDetails;
import ssafy.project.baekgu.common.advice.SuccessResponse;

@RestController
@RequestMapping("/api/v1/ai/analysis")
@RequiredArgsConstructor
public class SingleAnalysisController {

    private final SingleAnalysisService singleAnalysisService;

    @GetMapping("/detail/{singleAnalysisId}")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse getSingleAnalysisReportDetail(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @PathVariable Long singleAnalysisId
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        SingleAnalysisDetailResponseDto singleAnalysisDetailResponseDto = singleAnalysisService.getSingleAnalysisDetail(userId, singleAnalysisId);
        return SuccessResponse.success("단일 분석 카드 조회 성공", singleAnalysisDetailResponseDto);
    }

    @GetMapping("/summary/{customUserReportId}")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse getSingleAnalysisSummaryList(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @PathVariable Long customUserReportId
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        SingleAnalysisSummaryListResponseDto singleAnalysisSummaryListResponseDto = singleAnalysisService.getSingleAnalysisSummaries(userId, customUserReportId);
        return SuccessResponse.success("단일 분석 카드 요약 리스트 조회 성공", singleAnalysisSummaryListResponseDto);
    }

}
