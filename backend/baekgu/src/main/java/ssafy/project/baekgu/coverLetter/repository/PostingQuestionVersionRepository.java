package ssafy.project.baekgu.coverLetter.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.coverLetter.entity.PostingQuestionVersion;
import ssafy.project.baekgu.coverLetter.repository.query.PostingQuestionVersionQueryRepository;

public interface PostingQuestionVersionRepository extends JpaRepository<PostingQuestionVersion, Long>,
    PostingQuestionVersionQueryRepository {

    Long countByCoverLetterQuestion_Id(Long questionId);

    List<PostingQuestionVersion> findAllByCoverLetterQuestion_IdOrderByVersionNameAsc(Long coverLetterQuestionId);

    boolean existsByCoverLetterQuestion_IdAndGitRepo(Long coverLetterQuestionId, Long gitRepoId);
}
