package ssafy.project.baekgu.ai.dto.response;

import lombok.Builder;
import ssafy.project.baekgu.ai.entity.CustomUserReportAnalysisStatus;

@Builder
public record CustomUserReportStatusResponse(
        Long reportId,
        CustomUserReportAnalysisStatus buildStatus,
        int progress
) {
}
