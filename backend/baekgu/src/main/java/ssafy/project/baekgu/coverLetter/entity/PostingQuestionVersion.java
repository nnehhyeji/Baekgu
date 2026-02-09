package ssafy.project.baekgu.coverLetter.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;
import java.util.List;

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
    private CoverLetterQuestion coverLetterQuestion;

    @NotNull
    @Column(name = "gitRepoId")
    private Long gitRepo;

    @NotNull
    @Column(name = "version_name")
    private Long versionName;

    @NotNull
    @Column(name = "question_content", columnDefinition = "TEXT")
    private String questionContent;

    @NotNull
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "appeal_points", columnDefinition = "json")
    private List<String> appealPoints;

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
    public void updateContent(String content) {
        this.questionContent = content;
        if (content != null) {
            this.currentChars = (long) content.replace(" ", "").length();
        } else {
            this.currentChars = 0L;
        }
    }
}