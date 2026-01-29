package ssafy.project.baekgu.ai.dto.response;

import ssafy.project.baekgu.ai.entity.CoreFeature;

import java.util.List;

public record CoreFeatureListResponseDto(
        List<CoreFeatureResponseDto> coreFeatureList
) {
    public static CoreFeatureListResponseDto from(List<CoreFeature> features) {
        return new CoreFeatureListResponseDto(
                features.stream().map(CoreFeatureResponseDto::from).toList()
        );
    }
}