package ssafy.project.baekgu.ai.dto.response;

import lombok.Builder;

import java.util.List;

@Builder
public record AnalysisGithubRepositoryListResponseDto(
        List<AnalysisGithubRepositoryResponseDto> analysisGithubRepositoryList
) {
}
