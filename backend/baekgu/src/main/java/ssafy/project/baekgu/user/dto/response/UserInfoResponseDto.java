package ssafy.project.baekgu.user.dto.response;

import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.entity.UserRole;

import java.time.LocalDateTime;

public record UserInfoResponseDto(
        Long userId,
        String email,
        String description,
        String nickname,
        String profileImage,
        UserRole userRole, // 권한 필드 추가
        LocalDateTime createdAt) {
    public static UserInfoResponseDto from(User user) {
        return new UserInfoResponseDto(
                user.getId(),
                user.getEmail(),
                user.getDescription(),
                user.getNickname(),
                user.getProfileImage(),
                user.getUserRole(), // 권한 정보 매핑
                user.getCreatedAt()
        );
    }
}
