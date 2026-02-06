package ssafy.project.baekgu.user.dto.response;

import lombok.Builder;
import ssafy.project.baekgu.payment.entity.UserCredit;
import ssafy.project.baekgu.user.entity.SocialAccount;
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.entity.UserRole;

import java.time.LocalDateTime;

@Builder
public record MyPageResponseDto(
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
        UserRole userRole,
        long bookmarkCount,
        long reportCount,
        double passRate,
        Long userCredit
) {
    public static MyPageResponseDto from(
            User user,
            SocialAccount socialAccount,
            long bookmarkCount,
            long reportCount,
            double passRate,
            UserCredit userCredit) {
        return MyPageResponseDto.builder()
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
                .bookmarkCount(bookmarkCount)
                .reportCount(reportCount)
                .passRate(passRate)
                .userCredit(userCredit.getRemainingCount())
                .build();
    }
}
