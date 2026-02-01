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
        // currentChars는 공백 제외 길이로 저장? 아니면 DB에는 그냥 길이 저장하고 조회할 때 빼나? 
        // 기존 코드: this.currentChars = ... 
        // 요구사항: 조회할 때 공백 뺌. 저장할 때도 뺴서 저장하는게 일관성 있나?
        // 사용자가 "역량 잘 모르겠음." 글자를 공백 미포함으로 세서 넘겨줬으면 좋겠어 -> 조회 시점 요구사항.
        // DB 컬럼이 currentChars니까 DB에 저장될 때도 공백 제외 값으로 넣는게 안전.
        if (content != null) {
            this.currentChars = (long) content.replace(" ", "").length();
        } else {
            this.currentChars = 0L;
        }
    }
}