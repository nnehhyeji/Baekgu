package ssafy.project.baekgu.auth.dto.response;

import lombok.*;

@NoArgsConstructor
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Builder
@Getter
public class AuthResultDto {
    private LocalLoginResponseDto localLoginResponseDto;
    private SocialAccountResponseDto socialAccountResponseDto;
    private String accessToken;
    private String refreshToken;
}
