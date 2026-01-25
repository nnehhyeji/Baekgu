package ssafy.project.baekgu.ai.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Entity
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Table(name = "single_analysis")
public class SingleAnalysis {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "custom_user_report_id")
    private CustomUserReport customUserReportId;

    @NotNull
    @Column(columnDefinition = "JSON")
    private String languages;

    @NotNull
    @Column(columnDefinition = "JSON")
    private String libraries;

    @NotNull
    @Column(columnDefinition = "JSON")
    private String frameworks;

    @NotNull
    private String domain;

    @NotNull
    @Column(name = "improvement_plan", columnDefinition = "TEXT")
    private String improvementPlan;

    @NotNull
    @Column(name = "main_point_content", columnDefinition = "TEXT")
    private String mainPointContent;

    @NotNull
    @Column(name = "cooperation_point_content", columnDefinition = "TEXT")
    private String cooperationPointContent;

    @NotNull
    @Column(name = "project_summary")
    private String projectSummary;
}
