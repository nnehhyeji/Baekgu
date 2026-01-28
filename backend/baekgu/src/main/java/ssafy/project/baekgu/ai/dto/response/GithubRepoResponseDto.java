package ssafy.project.baekgu.ai.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

public record GithubRepoResponseDto(
        @JsonProperty("name") // github api에서 제공해주는 dto 형식 맞춤
        String repoName, // 내가 보기 편한 변수명

        @JsonProperty("full_name")
        String repoFullName,

        @JsonProperty("html_url")
        String githubUrl,

        @JsonProperty("default_branch")
        String defaultBranch,

        @JsonProperty("updated_at")
        String updatedAt
) {}