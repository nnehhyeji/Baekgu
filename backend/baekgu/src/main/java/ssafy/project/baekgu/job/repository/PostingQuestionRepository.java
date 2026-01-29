package ssafy.project.baekgu.job.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.job.entity.JobPosting;
import ssafy.project.baekgu.job.entity.PostingQuestion;

public interface PostingQuestionRepository extends JpaRepository<PostingQuestion, Long> {
}
