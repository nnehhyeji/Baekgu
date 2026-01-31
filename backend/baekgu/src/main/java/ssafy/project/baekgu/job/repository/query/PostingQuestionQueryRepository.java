package ssafy.project.baekgu.job.repository.query;

import java.util.List;
import ssafy.project.baekgu.job.entity.PostingQuestion;

public interface PostingQuestionQueryRepository {
    List<PostingQuestion> findByJobPostingId(Long jobPostingId);

}
