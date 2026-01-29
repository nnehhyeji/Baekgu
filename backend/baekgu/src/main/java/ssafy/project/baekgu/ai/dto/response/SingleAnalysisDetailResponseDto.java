package ssafy.project.baekgu.ai.dto.response;

import ssafy.project.baekgu.ai.entity.SingleAnalysis;

public record SingleAnalysisDetailResponseDto(
        String projectSubject,
        String frameworks,
        String improvementSuggestions,
        String collaborationStyle,
        String owner,
        String repo,
        String language,
        CoreFeatureListResponseDto coreFeatures
) {
    public static SingleAnalysisDetailResponseDto of(SingleAnalysis analysis, CoreFeatureListResponseDto coreFeatures) {
        return new SingleAnalysisDetailResponseDto(
                analysis.getProjectSubject(),
                analysis.getFrameworks(),
                analysis.getImprovementSuggestions(),
                analysis.getCollaborationStyle(),
                analysis.getOwner(),
                analysis.getRepo(),
                analysis.getLanguage(),
                coreFeatures
        );
    }
}