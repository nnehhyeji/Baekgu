package ssafy.project.baekgu.job.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.List;
import java.util.Map;

@Entity
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Table(name = "job_postings_ocr")
public class JobPostingOCR {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "job_posting_id", nullable = false)
    private JobPosting jobPosting;

    @Column(name = "company_name")
    private String companyName;

    @Column(name = "career_level")
    private String careerLevel;

    @Column(name = "employment_type")
    private String employmentType;

    @Column(name = "category")
    private String category;

    @Column(name = "job_title")
    private String jobTitle;

    @Column(name = "location")
    private String location;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "main_tasks", columnDefinition = "json")
    private List<String> mainTasks;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "required_skills", columnDefinition = "json")
    private List<String> requiredSkills;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "qualifications", columnDefinition = "json")
    private List<String> qualifications;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "preferred", columnDefinition = "json")
    private List<String> preferred;

}