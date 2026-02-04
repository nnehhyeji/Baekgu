package ssafy.project.baekgu.job.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Table(name = "job_postings")
public class JobPosting {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @Column(name = "jasoseol_id")
    private Long jasoseolId;

    @NotNull
    @Column(name = "company_name")
    private String companyName;

    @NotNull
    @Column(name = "company_image")
    private String companyImage;

    @NotNull
    @Column(name = "recruit_title")
    private String recruitTitle;

    @NotNull
    @Column(name = "job_role")
    private String jobRole;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "company_type")
    private CompanyType companyType;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "career_type")
    private CareerType careerType;

    @NotNull
    @Column(name = "detail_url")
    private String detailUrl;

    @NotNull
    @Column(name = "career_site_url", columnDefinition = "TEXT")
    private String careerSiteUrl;

    @NotNull
    @Column(name = "recruit_image", columnDefinition = "TEXT")
    private String recruitImage;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "employment_type")
    private EmploymentType employmentType; // 상시 채용 유무 UNTIL_FILLED = 상시채용

    @NotNull
    @Column(name = "employment_start_date")
    private LocalDateTime employmentStartDate;

    @NotNull
    @Column(name = "employment_end_date")
    private LocalDateTime employmentEndDate;

    @Column(name = "company_analysis", columnDefinition = "TEXT")
    private String companyAnalysis; // 기업 분석

    @Column(name = "recent_trend", columnDefinition = "TEXT")
    private String recentTrend;

    @NotNull
    @Builder.Default
    @Column(name = "view_count")
    private Long viewCount = 0L;

    public void increaseViewCount() {
        this.viewCount++;
    }
}
