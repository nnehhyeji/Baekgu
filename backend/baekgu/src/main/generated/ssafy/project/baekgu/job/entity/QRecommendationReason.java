package ssafy.project.baekgu.job.entity;

import static com.querydsl.core.types.PathMetadataFactory.*;

import com.querydsl.core.types.dsl.*;

import com.querydsl.core.types.PathMetadata;
import javax.annotation.processing.Generated;
import com.querydsl.core.types.Path;
import com.querydsl.core.types.dsl.PathInits;


/**
 * QRecommendationReason is a Querydsl query type for RecommendationReason
 */
@Generated("com.querydsl.codegen.DefaultEntitySerializer")
public class QRecommendationReason extends EntityPathBase<RecommendationReason> {

    private static final long serialVersionUID = -518933525L;

    private static final PathInits INITS = PathInits.DIRECT2;

    public static final QRecommendationReason recommendationReason1 = new QRecommendationReason("recommendationReason1");

    public final NumberPath<Long> customUserReportId = createNumber("customUserReportId", Long.class);

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final QJobPosting jobPosting;

    public final StringPath recommendationReason = createString("recommendationReason");

    public final NumberPath<Long> score = createNumber("score", Long.class);

    public final ssafy.project.baekgu.user.entity.QUser user;

    public QRecommendationReason(String variable) {
        this(RecommendationReason.class, forVariable(variable), INITS);
    }

    public QRecommendationReason(Path<? extends RecommendationReason> path) {
        this(path.getType(), path.getMetadata(), PathInits.getFor(path.getMetadata(), INITS));
    }

    public QRecommendationReason(PathMetadata metadata) {
        this(metadata, PathInits.getFor(metadata, INITS));
    }

    public QRecommendationReason(PathMetadata metadata, PathInits inits) {
        this(RecommendationReason.class, metadata, inits);
    }

    public QRecommendationReason(Class<? extends RecommendationReason> type, PathMetadata metadata, PathInits inits) {
        super(type, metadata, inits);
        this.jobPosting = inits.isInitialized("jobPosting") ? new QJobPosting(forProperty("jobPosting")) : null;
        this.user = inits.isInitialized("user") ? new ssafy.project.baekgu.user.entity.QUser(forProperty("user")) : null;
    }

}

