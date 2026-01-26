package ssafy.project.baekgu.auth.dto.response;

import lombok.Builder;
import ssafy.project.baekgu.user.entity.User;

import java.time.LocalDateTime;

@Builder
public record LocalLoginResponseDto(
        Long userId,
        String email,
        String description,
        String nickname,
        String profileImage,
        LocalDateTime createdAt
) {
    public static LocalLoginResponseDto from(User user) {
        return new LocalLoginResponseDto(
                user.getId(),
                user.getEmail(),
                user.getDescription(),
                user.getNickname(),
                user.getProfileImage(),
                user.getCreatedAt()
        );
    }
}
