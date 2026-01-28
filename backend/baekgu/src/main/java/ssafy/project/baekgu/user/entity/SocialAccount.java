package ssafy.project.baekgu.user.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Entity
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Table(name = "social_accounts")
public class SocialAccount {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @NotNull
    @Builder.Default
    private String provider = "GITHUB";

    @NotNull
    @Column(name = "provider_user_Id")
    private Long providerUser;

    @NotNull
    @Column(name = "github_url")
    private String githubUrl;

    @NotNull
    @Column(name = "github_access_token")
    private String githubAccessToken;

    public void updateAccessToken(String token) {
        this.githubAccessToken = token;
    }

}
