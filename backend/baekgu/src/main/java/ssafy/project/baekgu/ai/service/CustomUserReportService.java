package ssafy.project.baekgu.ai.service;

import org.springframework.data.domain.Pageable;
import org.springframework.web.multipart.MultipartFile;
import ssafy.project.baekgu.ai.dto.request.AnalysisCallbackDto;
import ssafy.project.baekgu.ai.dto.request.CustomUserReportNameUpdateRequestDto;
import ssafy.project.baekgu.ai.dto.request.MultiAnalysisRequestDto;
import ssafy.project.baekgu.ai.dto.response.*;

import java.io.IOException;

public interface CustomUserReportService {

    RecommendJobPostingListResponseDto getRecommendedJobPostings(Long userId);

    Long triggerAnalysis(Long userId, MultiAnalysisRequestDto multiAnalysisRequestDto, MultipartFile portfolio) throws IOException;

    CustomUserReportListResponseDto getCustomUserReportList(Long userId, Pageable pageable);

    void deleteCustomUserReportById(Long userId, Long customUserReportId);

    CustomUserReportNameUpdateResponseDto updateCustomUserReportNameById(Long userId, Long customUserReportId, CustomUserReportNameUpdateRequestDto customUserReportNameUpdateRequestDto);

    void updateProgressFromAi(AnalysisCallbackDto analysisCallbackDto);

    CustomUserReportStatusResponse getReportStatus(Long userId, Long reportId);

    CustomUserReportAnalysisReasonResponseDto getUserReportDetail(Long userId, Long reportId);

    RecommendJobPostingListResponseDto getRecommendedJobPostingsByCustomUserReportId(Long userId, Long reportId);
}
