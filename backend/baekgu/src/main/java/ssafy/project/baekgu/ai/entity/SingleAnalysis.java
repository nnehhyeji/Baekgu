package ssafy.project.baekgu.ai.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import ssafy.project.baekgu.user.entity.User;

import java.util.ArrayList;
import java.util.List;

@Entity
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Table(name = "single_analysis")
public class SingleAnalysis {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @NotNull
    @Column(name = "project_subject")
    private String projectSubject;

    @NotNull
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "frameworks", columnDefinition = "json")
    private String frameworks;

    @NotNull
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "improvement_suggestions", columnDefinition = "json")
    private String improvementSuggestions;

    @NotNull
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "collaboration_style", columnDefinition = "json")
    private String collaborationStyle;

    @NotNull
    private String owner;

    @NotNull
    private String repo;

    @NotNull
    private String language;

//    // CoreFeature와의 1:N 관계 설정
//    @Builder.Default CaseCade는 DDL 설정
//    @OneToMany(mappedBy = "singleAnalysis", cascade = CascadeType.ALL, orphanRemoval = true)
//    private List<CoreFeature> coreFeatures = new ArrayList<>();

}