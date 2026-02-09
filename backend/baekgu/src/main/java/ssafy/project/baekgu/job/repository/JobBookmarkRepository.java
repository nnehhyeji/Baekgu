package ssafy.project.baekgu.job.repository;

import io.lettuce.core.dynamic.annotation.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import ssafy.project.baekgu.coverLetter.entity.CoverLetterQuestion;
import ssafy.project.baekgu.job.entity.JobBookmark;
import ssafy.project.baekgu.job.entity.JobPosting;

import java.util.List;
import java.util.Optional;
import java.util.Set;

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

    // OneToMany대신 사용하는 벌크 삭제,
    @Modifying // 데이터 변경 쿼리임을 명시
    @Query("DELETE FROM JobBookmark jb WHERE jb.jobBookmarkFolder.id = :folderId")
    void deleteByJobBookmarkFolderId(@Param("folderId") Long folderId);

    @Query("SELECT jb.jobPosting.id FROM JobBookmark jb WHERE jb.jobBookmarkFolder.user.id = :userId")
    Set<Long> findBookmarkedJobPostingIdsByUserId(@Param("userId") Long userId);
}