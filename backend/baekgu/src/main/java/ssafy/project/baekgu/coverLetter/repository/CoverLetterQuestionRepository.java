package ssafy.project.baekgu.coverLetter.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
import ssafy.project.baekgu.coverLetter.entity.CoverLetterQuestion;

public interface CoverLetterQuestionRepository extends JpaRepository<CoverLetterQuestion, Long> {

    @Query("SELECT q.id FROM CoverLetterQuestion q WHERE q.coverLetter.id = :coverLetterId ORDER BY q.questionNumber")
    List<Long> findAllIdsByCoverLetterId(@Param("coverLetterId") Long coverLetterId);

    Optional<CoverLetterQuestion> findByIdAndCoverLetter_Id(Long questionId, Long coverLetterId);
}
