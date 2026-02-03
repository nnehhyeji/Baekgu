package ssafy.project.baekgu.job.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.job.entity.PostingQuestion;
import ssafy.project.baekgu.job.entity.RecommendationReason;

public interface RecommendationReasonRepository extends JpaRepository<RecommendationReason, Long> {

    Optional<RecommendationReason> findFirstByUser_IdAndJobPosting_IdOrderByIdDesc(Long userId, Long jobPostingId);


}
