package ssafy.project.baekgu.coverLetter;

import jakarta.persistence.Entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import ssafy.project.baekgu.job.JobPosting;
import ssafy.project.baekgu.user.User;

import java.time.LocalDateTime;

@Entity
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Table(name = "cover_letters")
public class CoverLetter {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User userId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "job_posting_id", nullable = false)
    private JobPosting jobPostingId;

    @NotNull
    @Column(name = "job_posting_created_at")
    @CreatedDate
    private LocalDateTime jobPostingCreatedAt; // 자소서 생성일

    @NotNull
    @Column(name = "job_posting_modified_at")
    @LastModifiedDate
    private LocalDateTime jobPostingModifiedAt; // 자소서 수정일

    @NotNull
    @Column(name = "cover_letter_name")
    private String coverLetterName;

    @NotNull
    @Column(name = "job_role")
    private String jobRole;
}
