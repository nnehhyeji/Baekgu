package ssafy.project.baekgu.user.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;
import ssafy.project.baekgu.common.utils.Commons;

import java.time.LocalDateTime;

@Entity
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@EntityListeners(AuditingEntityListener.class)
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    private String email;

    @NotNull
    private String nickname;

    @NotNull
    private String password;

    @NotNull
    @Builder.Default
    private String description = "안녕하세요!";

    @NotNull
    @Column(name = "profile_image")
    @Builder.Default
    private String profileImage = "https://naver.com"; // 프로필 이미지 기본 이미지 선정하기

    @NotNull
    @Column(name = "provider_type")
    @Builder.Default
    private Boolean providerType = false;

    @NotNull
    @CreatedDate
    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @NotNull
    @Builder.Default
    @Enumerated(EnumType.STRING)
    private UserRole userRole = UserRole.USER;

    private String team;

    private String phoneNumber;

    public void updatePassword(String encodedPassword) {
        this.password = encodedPassword;
    }

    public void updateUserToGithubUser(UserRole userRole, String githubAccessToken) {
        this.userRole = userRole;
        this.providerType = true;
    }

    // 마이페이지 수정 화면 보니 들어간 값들만 수정함, -> 아래처럼 들어오는 값들만 수정
    public void updateProfile(String description, String team, String nickname, String encodedPassword, String phoneNumber) {
        if (description != null) this.description = description;
        if (team != null) this.team = team;
        if (nickname != null) this.nickname = nickname;
        if (encodedPassword != null && !encodedPassword.isBlank()) this.password = encodedPassword;
        if (phoneNumber != null) this.phoneNumber = phoneNumber;
    }

    public void updateProfileImage(String profileImageUrl) {
        this.profileImage = profileImageUrl;
    }

    public void deleteProfileImage() {
        this.profileImage = Commons.DEFAULT_IMAGE;
    }

}
