package ssafy.project.baekgu.ai.dto.response;

import ssafy.project.baekgu.ai.entity.SingleAnalysis;
import tools.jackson.databind.ObjectMapper;

public record SingleAnalysisDetailResponseDto(
        Long id,
        String projectSubject,
        Object frameworks,             // String -> Object (JSON Array로 나감)
        Object improvementSuggestions,  // String -> Object
        Object collaborationStyle,      // String -> Object (JSON Object로 나감)
        String owner,
        String repo,
        String language,
        CoreFeatureListResponseDto coreFeatures
) {
    public static SingleAnalysisDetailResponseDto of(
            SingleAnalysis analysis,
            CoreFeatureListResponseDto coreFeatures,
            ObjectMapper objectMapper
    ) {
        return new SingleAnalysisDetailResponseDto(
                analysis.getId(),
                analysis.getProjectSubject(),
                parseJson(analysis.getFrameworks(), objectMapper),
                parseJson(analysis.getImprovementSuggestions(), objectMapper),
                parseJson(analysis.getCollaborationStyle(), objectMapper),
                analysis.getOwner(),
                analysis.getRepo(),
                analysis.getLanguage(),
                coreFeatures
        );
    }

    private static Object parseJson(String json, ObjectMapper objectMapper) {
        try {
            return objectMapper.readTree(json);
        } catch (Exception e) {
            return json;
        }
    }
}