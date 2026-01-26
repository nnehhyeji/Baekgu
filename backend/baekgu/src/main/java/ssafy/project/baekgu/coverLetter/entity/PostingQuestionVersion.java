package ssafy.project.baekgu.coverLetter.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

@Entity
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@EntityListeners(AuditingEntityListener.class)
@Table(name = "posting_question_versions")
public class PostingQuestionVersion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cover_letter_question_id", nullable = false)
    private CoverLetterQuestion coverLetterQuestionId;

    @NotNull
    @Column(name = "gitRepoId")
    private Long gitRepoId;

    @NotNull
    @Column(name = "version_name")
    private Long versionName;

    @NotNull
    @Column(name = "question_content", columnDefinition = "TEXT")
    private String questionContent;

    @NotNull
    @Column(name = "appeal_points", columnDefinition = "JSON")
    private String appealPoints; // JSON 타입은 데이터베이스 환경에 따라 String 또는 별도 컨버터 사용 권장

    @NotNull
    @Column(name = "current_chars")
    private Long currentChars;

    @NotNull
    @Column(name = "created_at")
    @CreatedDate
    private LocalDateTime createdAt;

    @NotNull
    @Column(name = "modified_at")
    @LastModifiedDate
    private LocalDateTime modifiedAt;
}