package ssafy.project.baekgu.ai.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.ai.entity.CustomUserReport;

public interface CustomUserReportRepository extends JpaRepository<CustomUserReport, Long> {
}
