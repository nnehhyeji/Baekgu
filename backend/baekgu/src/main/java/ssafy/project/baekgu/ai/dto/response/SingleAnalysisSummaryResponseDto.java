package ssafy.project.baekgu.ai.dto.response;

import ssafy.project.baekgu.ai.entity.SingleAnalysis;

public record SingleAnalysisSummaryResponseDto(
        Long id,
        String projectSubject,
        String owner,
        String repo
) {
    public static SingleAnalysisSummaryResponseDto from(SingleAnalysis analysis) {
        return new SingleAnalysisSummaryResponseDto(
                analysis.getId(),
                analysis.getProjectSubject(),
                analysis.getOwner(),
                analysis.getRepo()
        );
    }
}