package ssafy.project.baekgu.user.dto.response;

import lombok.Builder;
import ssafy.project.baekgu.user.entity.SocialAccount;
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.entity.UserRole;

import java.time.LocalDateTime;

@Builder
public record UpdateMyPageResponseDto(
        Long userId,
        String email,
        String description,
        String nickname,
        String profileImage,
        Boolean providerType,
        String githubUrl,
        LocalDateTime createdAt,
        String phoneNumber,
        String team,
        UserRole userRole
) {
    public static UpdateMyPageResponseDto from(
            User user,
            SocialAccount socialAccount) {
        return UpdateMyPageResponseDto.builder()
                .userId(user.getId())
                .email(user.getEmail())
                .description(user.getDescription())
                .nickname(user.getNickname())
                .profileImage(user.getProfileImage())
                .providerType(user.getProviderType())
                .githubUrl(socialAccount != null ? socialAccount.getGithubUrl() : null)
                .createdAt(user.getCreatedAt())
                .phoneNumber(user.getPhoneNumber())
                .team(user.getTeam())
                .userRole(user.getUserRole())
                .build();
    }
}
