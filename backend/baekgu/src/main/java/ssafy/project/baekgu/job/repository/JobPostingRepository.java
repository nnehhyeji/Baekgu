package ssafy.project.baekgu.job.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.job.entity.JobPosting;
import ssafy.project.baekgu.job.repository.query.JobPostingQueryRepository;

import java.util.Optional;

public interface JobPostingRepository extends JpaRepository<JobPosting, Long>,
        JobPostingQueryRepository {

}
