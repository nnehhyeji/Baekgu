package ssafy.project.baekgu.job.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Entity
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Table(name = "company_analysis")
public class CompanyAnalysis {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "job_posting_id", nullable = false)
    private JobPosting jobPosting;

    @NotNull
    @Column(name = "company_summary", columnDefinition = "TEXT")
    private String companySummary;

    @NotNull
    @Column(name = "recent_trend", columnDefinition = "TEXT")
    private String recentTrend;

}
