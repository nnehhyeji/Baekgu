package ssafy.project.baekgu.coverLetter.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Entity
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Table(name = "cover_letter_questions")
public class CoverLetterQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cover_letter_id", nullable = false)
    private CoverLetter coverLetterId;

    @NotNull
    @Column(name = "question_text")
    private String questionText;

    @Column(name = "max_chars")
    private Long maxChars;

    @NotNull
    @Column(name = "question_number")
    private Long questionNumber;
}

