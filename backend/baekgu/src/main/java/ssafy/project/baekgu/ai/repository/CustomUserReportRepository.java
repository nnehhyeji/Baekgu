package ssafy.project.baekgu.ai.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.ai.entity.CustomUserReport;

import java.util.Optional;

public interface CustomUserReportRepository extends JpaRepository<CustomUserReport, Long> {

    Optional<Long> findFirstByUserIdOrderByCreatedAtDesc(Long userId);

    long countByUserId(Long userId);
}
