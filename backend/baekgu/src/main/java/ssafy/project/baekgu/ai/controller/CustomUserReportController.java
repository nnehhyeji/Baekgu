package ssafy.project.baekgu.ai.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.thirdparty.jackson.core.JsonProcessingException;
import ssafy.project.baekgu.ai.dto.request.AnalysisCallbackDto;
import ssafy.project.baekgu.ai.dto.request.CustomUserReportNameUpdateRequestDto;
import ssafy.project.baekgu.ai.dto.request.MultiAnalysisRequestDto;
import ssafy.project.baekgu.ai.dto.response.*;
import ssafy.project.baekgu.ai.service.CustomUserReportService;
import ssafy.project.baekgu.auth.security.CustomUserDetails;
import ssafy.project.baekgu.common.advice.SuccessResponse;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;

@RestController
@RequestMapping("/api/v1/ai/recommendations")
@RequiredArgsConstructor
public class CustomUserReportController {

    private final CustomUserReportService customUserReportService;

    // SLACK API MONITORING 대상
    @GetMapping("/reports/job-postings")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse recommendJobPosting(
            @AuthenticationPrincipal CustomUserDetails customUserDetails
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        RecommendJobPostingListResponseDto responseDto = customUserReportService.getRecommendedJobPostings(userId);
        return SuccessResponse.success("맞춤 공고 조회 성공", responseDto);
    }

    // SLACK API MONITORING 대상
    @GetMapping("/reports/job-postings/{customUserReportId}")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse recommendJobPostingByReportId(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @PathVariable("customUserReportId") Long customUserReportId
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        RecommendJobPostingListResponseDto responseDto = customUserReportService.getRecommendedJobPostingsByCustomUserReportId(userId, customUserReportId);
        return SuccessResponse.success("맞춤 공고 조회 성공 [유저 레포트 기반]", responseDto);
    }

    // SLACK API MONITORING 대상
    @PostMapping(value = "/reports/analysis", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.ACCEPTED)
    public SuccessResponse startAnalysis(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @RequestPart("payload") String payload,   // 🔥 핵심
            @RequestPart(value = "portfolio", required = false) MultipartFile portfolio
    ) throws IOException {

        ObjectMapper objectMapper = new ObjectMapper();
        MultiAnalysisRequestDto requestDto =
                objectMapper.readValue(payload, MultiAnalysisRequestDto.class);

        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;

        Long reportId = customUserReportService.triggerAnalysis(userId, requestDto, portfolio);

        return SuccessResponse.success("분석 요청이 성공적으로 접수되었습니다.", reportId);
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

    @GetMapping("/reports/{customUserReportId}")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse getCustomUserReportDetail(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @PathVariable Long customUserReportId
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        CustomUserReportAnalysisReasonResponseDto customUserReportAnalysisReasonResponseDto = customUserReportService.getUserReportDetail(userId, customUserReportId);
        return SuccessResponse.success("맞춤 공고 리포트 상세 조회 성공", customUserReportAnalysisReasonResponseDto);
    }

    @DeleteMapping("/reports/{customUserReportId}")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse deleteCustomUserReport(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @PathVariable Long customUserReportId
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        customUserReportService.deleteCustomUserReportById(userId, customUserReportId);
        return SuccessResponse.success("맞춤 공고 리포트 삭제 성공", null);
    }

    @PutMapping("/reports/{customUserReportId}")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse updateCustomUserReportName(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @PathVariable Long customUserReportId,
            @RequestBody CustomUserReportNameUpdateRequestDto customUserReportNameUpdateRequestDto
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        CustomUserReportNameUpdateResponseDto customUserReportNameUpdateResponseDto = customUserReportService.updateCustomUserReportNameById(userId, customUserReportId, customUserReportNameUpdateRequestDto);
        return SuccessResponse.success("맞춤 공고 리포트 이름 변경 성공", customUserReportNameUpdateResponseDto);
    }

    @PostMapping("/callback")
    public void updateAnalysisCallback(@RequestBody AnalysisCallbackDto analysisCallbackDto) {
        customUserReportService.updateProgressFromAi(analysisCallbackDto);
    }

    // 해당 API를 주기적으로 프론트에서 CALL
    @GetMapping("/reports/{reportId}/status")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse getReportStatus(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @PathVariable Long reportId
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        CustomUserReportStatusResponse status = customUserReportService.getReportStatus(userId, reportId);
        return SuccessResponse.success("리포트 상태 조회 성공", status);
    }


}
