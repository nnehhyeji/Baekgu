package ssafy.project.baekgu.job.repository;

import io.lettuce.core.dynamic.annotation.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import ssafy.project.baekgu.coverLetter.entity.CoverLetterQuestion;
import ssafy.project.baekgu.job.entity.JobBookmark;
import ssafy.project.baekgu.job.entity.JobPosting;

import java.util.List;
import java.util.Optional;

public interface JobBookmarkRepository extends JpaRepository<JobBookmark, Long> {
    long countByJobPostingId_Id(Long jobPostingId);

    boolean existsByJobPostingId_IdAndJobBookmarkFolderId_UserId(
            Long jobPostingId,
            Long userId
    );

    boolean existsByJobBookmarkFolderIdAndJobPostingId(Long folderId, Long jobPostingId);

    void deleteByJobBookmarkFolderIdAndJobPostingId(Long folderId, Long jobPostingId);

    @Query("SELECT b FROM JobBookmark b JOIN FETCH b.jobPosting WHERE b.jobBookmarkFolder.id = :folderId")
    Page<JobBookmark> findAllByJobBookmarkFolderId(@Param("folderId") Long folderId, Pageable pageable);

    @Query("SELECT jb.jobPosting.id FROM JobBookmark jb WHERE jb.jobBookmarkFolder.user.id = :userId AND jb.jobPosting.id IN :jobIds")
    List<Long> findBookmarkedJobIds(@Param("userId") Long userId, @Param("jobIds") List<Long> jobIds);

    // 특정 공고가 해당 유저의 어떤 폴더들에 저장되어 있는지 폴더 ID 리스트 반환
    @Query("SELECT jb.jobBookmarkFolder.id FROM JobBookmark jb " +
            "WHERE jb.jobBookmarkFolder.user.id = :userId " +
            "AND jb.jobPosting.id = :jobPostingId")
    List<Long> findFolderIdsByJobPostingId(@Param("userId") Long userId, @Param("jobPostingId") Long jobPostingId);

    long countByJobBookmarkFolder_User_Id(Long userId);
}