package ssafy.project.baekgu.job.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.job.entity.JobPosting;
import ssafy.project.baekgu.job.entity.PostingQuestion;
import ssafy.project.baekgu.job.repository.query.PostingQuestionQueryRepository;

public interface PostingQuestionRepository extends JpaRepository<PostingQuestion, Long>,
    PostingQuestionQueryRepository {
}
