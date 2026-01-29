package ssafy.project.baekgu.ai.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.ai.entity.GithubRepository;

public interface GithubRepositoryRepo extends JpaRepository<GithubRepository, Long> {
}
