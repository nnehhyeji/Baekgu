package ssafy.project.baekgu.user.dto.response;

import ssafy.project.baekgu.user.entity.User;

import java.time.LocalDateTime;

public record SignupResponseDto(
        Long userId,
        String email,
        String description,
        String nickname,
        String profileImage,
        Boolean providerType,
        LocalDateTime createdAt
) {
    public static SignupResponseDto from(User user) {
        return new SignupResponseDto(
                user.getId(),
                user.getEmail(),
                user.getDescription(),
                user.getNickname(),
                user.getProfileImage(),
                user.getProviderType(),
                user.getCreatedAt()
        );
    }
}
