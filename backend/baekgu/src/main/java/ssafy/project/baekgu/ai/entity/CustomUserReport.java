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

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private CustomUserReportAnalysisStatus buildStatus = CustomUserReportAnalysisStatus.PENDING;

    @Builder.Default
    private int progress = 0; // 진행률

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

    @Column(name = "user_identity", columnDefinition = "TEXT")
    private String userIdentity;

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

    // 비즈니스 로직: 진행률 및 상태 업데이트
    public void updateProgress(int progress, CustomUserReportAnalysisStatus status) {
        this.progress = progress;
        this.buildStatus = status;
    }

    public void updateCustomUserReportName(String updateName) {
        this.customUserReportName = updateName;
    }

    // COMPLTED  됐을때 아래 로직을 통해 저장됨,
    public void completeAnalysis(String targetRoles, String coreSkills, String projectExperienceSummary,
                                 String strengthKeywords, String collaborationSkills, String userIdentity,
                                 Long id1, Long id2, Long id3) {
        this.targetRoles = targetRoles;
        this.coreSkills = coreSkills;
        this.projectExperienceSummary = projectExperienceSummary;
        this.strengthKeywords = strengthKeywords;
        this.collaborationSkills = collaborationSkills;
        this.userIdentity = userIdentity;
        this.analysisId1 = id1;
        this.analysisId2 = id2;
        this.analysisId3 = id3;
        this.progress = 100;
        this.buildStatus = CustomUserReportAnalysisStatus.COMPLETED;
    }

}