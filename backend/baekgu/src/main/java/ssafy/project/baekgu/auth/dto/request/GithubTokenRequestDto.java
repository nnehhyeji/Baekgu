package ssafy.project.baekgu.auth.dto.request;

import lombok.*;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class GithubTokenRequestDto {
    private String client_id;
    private String client_secret;
    private String code;
}
