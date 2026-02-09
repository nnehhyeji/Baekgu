package ssafy.project.baekgu.job.repository;

import java.util.List;
import java.util.Optional;

import io.lettuce.core.dynamic.annotation.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import ssafy.project.baekgu.job.entity.PostingQuestion;
import ssafy.project.baekgu.job.entity.RecommendationReason;

public interface RecommendationReasonRepository extends JpaRepository<RecommendationReason, Long> {

    Optional<RecommendationReason> findByUser_IdAndJobPosting_Id(Long userId, Long jobPostingId);

    @Query("SELECT r FROM RecommendationReason r WHERE r.user.id = :userId ORDER BY r.score DESC")
    List<RecommendationReason> findRecommendationsByScore(@Param("userId") Long userId);

    Optional<RecommendationReason> findFirstByUser_IdAndJobPosting_IdOrderByIdDesc(Long userId, Long jobPostingId);

    @Query("SELECT r FROM RecommendationReason r " +
            "WHERE r.user.id = :userId AND r.customUserReportId = :reportId " +
            "ORDER BY r.score DESC")
    List<RecommendationReason> findByUserIdAndCustomUserReportIdOrderByScoreDesc(@Param("userId") Long userId, @Param("reportId") Long reportId);
}
