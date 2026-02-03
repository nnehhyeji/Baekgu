package ssafy.project.baekgu.ai.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.ai.entity.CustomUserReport;

import java.util.Optional;

public interface CustomUserReportRepository extends JpaRepository<CustomUserReport, Long> {

    long countByUserId(Long userId);

    Optional<CustomUserReport> findTopByUserIdOrderByCreatedAtDesc(Long userId);

    Page<CustomUserReport> findAllByUserId(Long userId, Pageable pageable);

}
