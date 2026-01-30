package ssafy.project.baekgu.ai.service;

import org.springframework.data.domain.Pageable;
import ssafy.project.baekgu.ai.dto.request.AnalysisCallbackDto;
import ssafy.project.baekgu.ai.dto.request.MultiAnalysisRequestDto;
import ssafy.project.baekgu.ai.dto.response.CustomUserReportAnalysisReasonResponseDto;
import ssafy.project.baekgu.ai.dto.response.CustomUserReportListResponseDto;
import ssafy.project.baekgu.ai.dto.response.CustomUserReportStatusResponse;
import ssafy.project.baekgu.ai.dto.response.RecommendJobPostingListResponseDto;

public interface CustomUserReportService {

    RecommendJobPostingListResponseDto getRecommendedJobPostings(Long userId, Long reportId, Pageable pageable);

    Long triggerAnalysis(Long userId, MultiAnalysisRequestDto multiAnalysisRequestDto);

    CustomUserReportListResponseDto getCustomUserReportList(Long userId, Pageable pageable);

    void deleteCustomUserReportById(Long userId, Long customUserReportId);

    void updateProgressFromAi(AnalysisCallbackDto analysisCallbackDto);

    CustomUserReportStatusResponse getReportStatus(Long userId, Long reportId) ;

    CustomUserReportAnalysisReasonResponseDto getUserReportDetail(Long userId, Long reportId);

}
