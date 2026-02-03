package ssafy.project.baekgu.job.repository;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.job.entity.PostingQuestion;
import ssafy.project.baekgu.job.entity.RecommendationReason;

public interface RecommendationReasonRepository extends JpaRepository<RecommendationReason, Long> {

    Optional<RecommendationReason> findByUser_IdAndJobPosting_Id(Long userId, Long jobPostingId);

    Page<RecommendationReason> findAllByUserIdOrderByScoreDesc(Long userId, Pageable pageable);

    Optional<RecommendationReason> findFirstByUser_IdAndJobPosting_IdOrderByIdDesc(Long userId, Long jobPostingId);

}
