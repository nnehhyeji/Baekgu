package ssafy.project.baekgu.coverLetter.entity;

import jakarta.persistence.Entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;
import ssafy.project.baekgu.job.entity.JobPosting;
import ssafy.project.baekgu.user.entity.User;

import java.time.LocalDateTime;

@Entity
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@EntityListeners(AuditingEntityListener.class)
@Table(name = "cover_letters")
public class CoverLetter {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "job_posting_id", nullable = false)
    private JobPosting jobPosting;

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
    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "cover_letter_status")
    private CoverLetterStatus coverLetterStatus = CoverLetterStatus.WRITING;

    @OneToMany(mappedBy = "coverLetter", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<CoverLetterQuestion> coverLetterQuestions = new java.util.ArrayList<>();

    public void rename(String newName) {
        this.coverLetterName = newName;
    }

    public void changeStatus(CoverLetterStatus newStatus) {
        this.coverLetterStatus = newStatus;
    }
}
