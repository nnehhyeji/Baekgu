package ssafy.project.baekgu.job.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.job.entity.JobBookmarkFolder;
import ssafy.project.baekgu.job.entity.JobPosting;

public interface JobPostingRepository extends JpaRepository<JobPosting, Long> {
}
