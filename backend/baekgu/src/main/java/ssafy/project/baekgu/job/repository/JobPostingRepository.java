package ssafy.project.baekgu.job.repository;

import io.lettuce.core.dynamic.annotation.Param;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import ssafy.project.baekgu.job.entity.JobPosting;
import ssafy.project.baekgu.job.repository.query.JobPostingQueryRepository;

import java.util.List;
import java.util.Optional;

public interface JobPostingRepository extends JpaRepository<JobPosting, Long>,
        JobPostingQueryRepository {

    @Query("SELECT j FROM JobPosting j WHERE j.jasoseolId IN :jasoseolIds " +
            "ORDER BY FIELD(j.jasoseolId, :jasoseolIds)")
    List<JobPosting> findAllByJasoseolIdInWithOrder(@Param("jasoseolIds") List<Long> jasoseolIds);

}
