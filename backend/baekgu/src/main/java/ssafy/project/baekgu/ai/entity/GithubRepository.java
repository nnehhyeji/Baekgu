package ssafy.project.baekgu.ai.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import ssafy.project.baekgu.user.entity.User;

import java.time.LocalDateTime;

@Entity
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Table(name = "github_repositories")
public class GithubRepository {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "single_analysis_id")
    private SingleAnalysis singleAnalysis;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @NotNull
    @Column(name = "repo_name")
    private String repoName;

    @NotNull
    @Column(name = "repo_full_name", unique = true)
    private String repoFullName; // owner/name 형태의 고유 식별자 (예: user123/baekgu-project)

    @NotNull
    @Column(name = "repo_url")
    private String repoUrl;

    @NotNull
    @Column(name = "updated_at")
    private LocalDateTime updatedAt; // 깃허브 상의 최종 업데이트 일시

}