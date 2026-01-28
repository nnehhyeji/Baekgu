package ssafy.project.baekgu.ai.dto.response;

public record GithubRepoResponseDto(
        String repoName,
        String repoFullName,
        String githubUrl,
        String defaultBranch,
        String updatedAt
) {
}
