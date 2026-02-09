package ssafy.project.baekgu.ai.dto.response;

import lombok.Builder;

@Builder
public record AnalysisGithubRepositoryResponseDto(
    Long singleAnalysisId,
    String repoFullName,
    String repoUrl
) {
}
