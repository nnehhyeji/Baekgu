package ssafy.project.baekgu.ai.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.ai.entity.CoreFeature;

import java.util.List;

public interface CoreFeatureRepository extends JpaRepository<CoreFeature, Long> {

    List<CoreFeature> findAllByAnalysisIdId(Long singleAnalysisId);

}
