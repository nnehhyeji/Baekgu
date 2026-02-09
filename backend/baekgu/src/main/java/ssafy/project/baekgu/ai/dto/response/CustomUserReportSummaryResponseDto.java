package ssafy.project.baekgu.ai.dto.response;

import ssafy.project.baekgu.ai.entity.CustomUserReport;

import java.time.LocalDateTime;

public record CustomUserReportSummaryResponseDto(
        Long id,
        String customUserReportName,
        LocalDateTime createdAt
) {
    public static CustomUserReportSummaryResponseDto of(CustomUserReport report) {
        String name = report.getCustomUserReportName(); // AI한테 이름 지어달라는거보다 그냥 형식 맞춰서 제작
        if (name == null || name.isBlank()) {
            name = report.getUser().getNickname() + "_" + report.getId();
        }

        return new CustomUserReportSummaryResponseDto(
                report.getId(),
                name,
                report.getCreatedAt()
        );
    }
}