package ssafy.project.baekgu.ai.dto.response;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDateTime;

@JsonIgnoreProperties(ignoreUnknown = true)
public record GithubRepoResponseDto(

        @JsonProperty(value = "owner", access = JsonProperty.Access.READ_ONLY)
        String ownerName,

        @JsonProperty("name")
        String repoName,

        @JsonProperty("full_name")
        String repoFullName,

        @JsonProperty("html_url")
        String githubUrl,

        @JsonProperty("default_branch")
        String defaultBranch,

        @JsonProperty("updated_at")
        LocalDateTime updatedAt

) {
    public GithubRepoResponseDto {
        // repoFullName(owner/repo)에서 owner 부분만 추출
        if (repoFullName != null && repoFullName.contains("/")) {
            ownerName = repoFullName.split("/")[0];
        } else {
            ownerName = "unknown";
        }
    }
}