package ssafy.project.baekgu.ai.dto.response;

import ssafy.project.baekgu.ai.entity.CoreFeature;

public record CoreFeatureResponseDto(
        String featureName,
        String featureDescription,
        String implementationMethod,
        String jobValue
) {
    public static CoreFeatureResponseDto from(CoreFeature feature) {
        return new CoreFeatureResponseDto(
                feature.getFeatureName(),
                feature.getFeatureDescription(),
                feature.getImplementationMethod(),
                feature.getJobValue()
        );
    }
}