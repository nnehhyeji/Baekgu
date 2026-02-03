package ssafy.project.baekgu.ai.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import ssafy.project.baekgu.ai.entity.CustomUserReport;

import java.util.Optional;

public interface CustomUserReportRepository extends JpaRepository<CustomUserReport, Long> {

    Optional<CustomUserReport> findFirstByUserIdOrderByCreatedAtDesc(Long userId);

    long countByUserId(Long userId);

    Page<CustomUserReport> findAllByUserId(Long userId, Pageable pageable);

    @Query("""
    select c.id
    from CustomUserReport c
    where c.user.id = :userId
    order by c.createdAt desc
    """)
    Optional<Long> findLatestReportIdByUserId(@Param("userId") Long userId);


    Optional<CustomUserReport> findFirstByUserIdOrderByIdDesc(Long userId);

}
