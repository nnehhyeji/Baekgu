package ssafy.project.baekgu.ai.dto.response;

import org.springframework.data.domain.Page;
import ssafy.project.baekgu.ai.entity.CustomUserReport;
import ssafy.project.baekgu.common.utils.PageInfo;
import ssafy.project.baekgu.common.utils.SortInfo;

import java.util.List;

public record CustomUserReportListResponseDto(
        PageInfo pageInfo,
        SortInfo sortInfo,
        List<CustomUserReportSummaryResponseDto> customUserReports
) {
    public static CustomUserReportListResponseDto of(
            Page<CustomUserReport> page,
            List<CustomUserReportSummaryResponseDto> reports
    ) {
        return new CustomUserReportListResponseDto(
                PageInfo.of(page),
                SortInfo.of(page),
                reports
        );
    }
}
