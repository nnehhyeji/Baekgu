package ssafy.project.baekgu.auth.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class GithubUserResponseDto {
    private Long id;           // providerUser 매칭용
    private String login;      // nickname 매칭용
    private String email;      // 유저 식별용

    @JsonProperty("avatar_url")
    private String avatarUrl;  // profileImage 매칭용

    @JsonProperty("html_url")
    private String htmlUrl;    // githubUrl 매칭용

    // 이메일이 null일 때 수동으로 설정하기 위함
    public void updateEmail(String email) {
        this.email = email;
    }
}