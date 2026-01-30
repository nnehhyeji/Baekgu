package ssafy.project.baekgu.ai.dto.response;

import lombok.Builder;

@Builder
public record CustomUserReportAnalysisReasonResponseDto(
        String userIdentity
) {
}
