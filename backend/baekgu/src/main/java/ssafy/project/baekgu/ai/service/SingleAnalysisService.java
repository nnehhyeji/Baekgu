package ssafy.project.baekgu.ai.service;

import ssafy.project.baekgu.ai.dto.response.SingleAnalysisDetailResponseDto;

public interface SingleAnalysisService {

    SingleAnalysisDetailResponseDto getSingleAnalysisDetail(Long userId, Long singleAnalysisId);
}
