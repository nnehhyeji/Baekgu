package ssafy.project.baekgu.ai.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.ai.entity.GithubRepository;

import java.util.List;

public interface GithubRepositoryRepo extends JpaRepository<GithubRepository, Long> {

    List<GithubRepository> findAllByUserId(Long userId);

    java.util.Optional<GithubRepository> findBySingleAnalysis_Id(Long singleAnalysisId);
}
