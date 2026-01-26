package ssafy.project.baekgu.ai.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.ai.entity.GithubRepository;
import ssafy.project.baekgu.ai.entity.SingleAnalysis;

public interface SingleAnalysisRepository extends JpaRepository<SingleAnalysis, Long> {
}
