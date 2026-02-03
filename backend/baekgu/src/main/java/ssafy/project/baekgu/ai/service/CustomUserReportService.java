package ssafy.project.baekgu.ai.service;

import org.springframework.data.domain.Pageable;
import ssafy.project.baekgu.ai.dto.request.AnalysisCallbackDto;
import ssafy.project.baekgu.ai.dto.request.CustomUserReportNameUpdateRequestDto;
import ssafy.project.baekgu.ai.dto.request.MultiAnalysisRequestDto;
import ssafy.project.baekgu.ai.dto.response.*;

public interface CustomUserReportService {

    RecommendJobPostingListResponseDto getRecommendedJobPostings(Long userId, Long reportId, Pageable pageable);

    Long triggerAnalysis(Long userId, MultiAnalysisRequestDto multiAnalysisRequestDto);

    CustomUserReportListResponseDto getCustomUserReportList(Long userId, Pageable pageable);

    void deleteCustomUserReportById(Long userId, Long customUserReportId);

    CustomUserReportNameUpdateResponseDto updateCustomUserReportNameById(Long userId, Long customUserReportId, CustomUserReportNameUpdateRequestDto customUserReportNameUpdateRequestDto);

    void updateProgressFromAi(AnalysisCallbackDto analysisCallbackDto);

    CustomUserReportStatusResponse getReportStatus(Long userId, Long reportId) ;

    CustomUserReportAnalysisReasonResponseDto getUserReportDetail(Long userId, Long reportId);

}
