package ssafy.project.baekgu.ai.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;
import ssafy.project.baekgu.user.entity.User;

import java.time.LocalDateTime;

@Entity
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@EntityListeners(AuditingEntityListener.class)
@Table(name = "custom_user_reports")
public class CustomUserReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "custom_user_report_name")
    private String customUserReportName;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "target_roles")
    private String targetRoles;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "core_skills", columnDefinition = "json")
    private String coreSkills;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "project_experience_summary", columnDefinition = "json")
    private String projectExperienceSummary;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "strength_keywords", columnDefinition = "json")
    private String strengthKeywords;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "collaboration_skills", columnDefinition = "json")
    private String collaborationSkills;

    @NotNull
    @Column(name = "user_identity", columnDefinition = "TEXT")
    private String userIdentity;

    @NotNull
    @Column(name = "analysis_id_1")
    private Long analysisId1;

    @Column(name = "analysis_id_2")
    private Long analysisId2;

    @Column(name = "analysis_id_3")
    private Long analysisId3;

    @NotNull
    @Column(name = "created_at", updatable = false)
    @CreatedDate
    private LocalDateTime createdAt; // 생성 일자

}