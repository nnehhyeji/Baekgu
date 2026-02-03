package ssafy.project.baekgu.job.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.job.entity.JobPosting;
import ssafy.project.baekgu.job.entity.PostingQuestion;
import ssafy.project.baekgu.job.repository.query.PostingQuestionQueryRepository;

public interface PostingQuestionRepository extends JpaRepository<PostingQuestion, Long>,
    PostingQuestionQueryRepository {

    Optional<PostingQuestion> findByJobPosting_IdAndQuestionText(Long jobPostingId, String questionText);
}
