package ssafy.project.baekgu.user.dto.response;

//{
//        "message": "회원가입에 성공했습니다.",
//        "data": {
//        "userId": 5,
//        "email": "server_test@naver.com",
//        "description": "안녕하세요",
//        "nickname": "김성훈테스트",
//        "profileImage": null,
//        "providerType": 0
//        "createAt": "2025-11-30T16:00:47.238996"
//        }
//        }./*String*/.

import ssafy.project.baekgu.user.entity.SocialAccount;
import ssafy.project.baekgu.user.entity.User;

import java.time.LocalDateTime;

public record SignupResponseDto(
        Long userId,
        String email,
        String description,
        String nickname,
        String profileImage,
        Boolean providerType,
        String githubUrl,
        LocalDateTime createdAt
) {
    public static SignupResponseDto from(User user, String githubUrl) {
        return new SignupResponseDto(
                user.getId(),
                user.getEmail(),
                user.getDescription(),
                user.getNickname(),
                user.getProfileImage(),
                user.getProviderType(),
                githubUrl,
                user.getCreatedAt()
        );
    }
}
