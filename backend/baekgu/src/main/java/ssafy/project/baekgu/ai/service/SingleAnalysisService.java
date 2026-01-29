package ssafy.project.baekgu.ai.service;

import ssafy.project.baekgu.ai.dto.response.SingleAnalysisDetailResponseDto;
import ssafy.project.baekgu.ai.dto.response.SingleAnalysisSummaryListResponseDto;

public interface SingleAnalysisService {

    SingleAnalysisDetailResponseDto getSingleAnalysisDetail(Long userId, Long singleAnalysisId);

    SingleAnalysisSummaryListResponseDto getSingleAnalysisSummaries(Long userId, Long customUserReportId);

}
