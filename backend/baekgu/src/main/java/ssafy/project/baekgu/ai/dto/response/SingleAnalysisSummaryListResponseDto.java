package ssafy.project.baekgu.ai.dto.response;

import java.util.List;

public record SingleAnalysisSummaryListResponseDto(
        List<SingleAnalysisSummaryResponseDto> singleAnalysisSummaryList
) {
    public static SingleAnalysisSummaryListResponseDto from(List<SingleAnalysisSummaryResponseDto> list) {
        return new SingleAnalysisSummaryListResponseDto(list);
    }
}