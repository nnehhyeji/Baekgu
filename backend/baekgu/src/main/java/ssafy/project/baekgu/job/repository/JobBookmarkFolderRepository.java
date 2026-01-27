package ssafy.project.baekgu.job.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.job.entity.JobBookmark;
import ssafy.project.baekgu.job.entity.JobBookmarkFolder;

public interface JobBookmarkFolderRepository extends JpaRepository<JobBookmarkFolder, Long> {

    boolean existsByFolderName(String folderName);
}
