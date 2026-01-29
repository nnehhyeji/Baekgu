package ssafy.project.baekgu.auth.dto.response;

import lombok.Builder;
import ssafy.project.baekgu.user.entity.SocialAccount;

@Builder
public record SocialAccountResponseDto(
        String provider,
        String githubUrl,
        Long providerUserId
) {
    public static SocialAccountResponseDto from(SocialAccount socialAccount) {
        if (socialAccount == null) return null;
        return SocialAccountResponseDto.builder()
                .provider(socialAccount.getProvider())
                .githubUrl(socialAccount.getGithubUrl())
                .providerUserId(socialAccount.getProviderUser())
                .build();
    }
}
