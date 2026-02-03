package ssafy.project.baekgu.ai.dto.response;

import lombok.Builder;

@Builder
public record CustomUserReportNameUpdateResponseDto(
        Long customUserReportId,
        String updateReportName
) {
}
