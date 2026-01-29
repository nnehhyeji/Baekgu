package ssafy.project.baekgu.ai.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Table(name = "core_features")
public class CoreFeature {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "analysis_id", nullable = false)
    private SingleAnalysis analysisId;

    @Column(name = "feature_name")
    private String featureName;

    @Column(name = "feature_description", columnDefinition = "TEXT")
    private String featureDescription;

    @Column(name = "implementation_method", columnDefinition = "TEXT")
    private String implementationMethod;

    @Column(name = "job_value", columnDefinition = "TEXT")
    private String jobValue;

}