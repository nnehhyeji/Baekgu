package ssafy.project.baekgu.job.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.coverLetter.entity.CoverLetterQuestion;
import ssafy.project.baekgu.job.entity.JobBookmark;

public interface JobBookmarkRepository extends JpaRepository<JobBookmark, Long> {
    long countByJobPostingId_Id(Long jobPostingId);

    boolean existsByJobPostingId_IdAndJobBookmarkFolderId_UserId(
        Long jobPostingId,
        Long userId
    );
}
