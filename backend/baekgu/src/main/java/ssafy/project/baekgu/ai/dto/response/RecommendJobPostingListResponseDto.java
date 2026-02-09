package ssafy.project.baekgu.ai.dto.response;

import lombok.Builder;

import java.util.List;

@Builder
public record RecommendJobPostingListResponseDto(
        List<RecommendJobPostingResponseDto> jobPostings
) {
    public static RecommendJobPostingListResponseDto of(List<RecommendJobPostingResponseDto> dtoList) {
        return RecommendJobPostingListResponseDto.builder()
                .jobPostings(dtoList)
                .build();
    }
}
