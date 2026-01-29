package ssafy.project.baekgu.job.repository;

import io.lettuce.core.dynamic.annotation.Param;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import ssafy.project.baekgu.job.dto.response.BookmarkFolderResponseDto;
import ssafy.project.baekgu.job.entity.JobBookmark;
import ssafy.project.baekgu.job.entity.JobBookmarkFolder;

import java.util.List;

public interface JobBookmarkFolderRepository extends JpaRepository<JobBookmarkFolder, Long> {

    boolean existsByFolderName(String folderName);

    // N+1 방지
    @Query("SELECT new ssafy.project.baekgu.job.dto.response.BookmarkFolderResponseDto(f.id, f.folderName, COUNT(b)) " +
            "FROM JobBookmarkFolder f " +
            "LEFT JOIN JobBookmark b ON b.jobBookmarkFolder = f " +
            "WHERE f.user.id = :userId " +
            "GROUP BY f.id, f.folderName")
    List<BookmarkFolderResponseDto> findFolderListWithCountByUserId(@Param("userId") Long userId);

    List<JobBookmarkFolder> findAllByUserId(Long userId);
}
