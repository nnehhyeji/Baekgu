package ssafy.project.baekgu.ai.entity;

import static com.querydsl.core.types.PathMetadataFactory.*;

import com.querydsl.core.types.dsl.*;

import com.querydsl.core.types.PathMetadata;
import javax.annotation.processing.Generated;
import com.querydsl.core.types.Path;
import com.querydsl.core.types.dsl.PathInits;


/**
 * QCoreFeature is a Querydsl query type for CoreFeature
 */
@Generated("com.querydsl.codegen.DefaultEntitySerializer")
public class QCoreFeature extends EntityPathBase<CoreFeature> {

    private static final long serialVersionUID = -736950490L;

    private static final PathInits INITS = PathInits.DIRECT2;

    public static final QCoreFeature coreFeature = new QCoreFeature("coreFeature");

    public final QSingleAnalysis analysisId;

    public final StringPath featureDescription = createString("featureDescription");

    public final StringPath featureName = createString("featureName");

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final StringPath implementationMethod = createString("implementationMethod");

    public final StringPath jobValue = createString("jobValue");

    public QCoreFeature(String variable) {
        this(CoreFeature.class, forVariable(variable), INITS);
    }

    public QCoreFeature(Path<? extends CoreFeature> path) {
        this(path.getType(), path.getMetadata(), PathInits.getFor(path.getMetadata(), INITS));
    }

    public QCoreFeature(PathMetadata metadata) {
        this(metadata, PathInits.getFor(metadata, INITS));
    }

    public QCoreFeature(PathMetadata metadata, PathInits inits) {
        this(CoreFeature.class, metadata, inits);
    }

    public QCoreFeature(Class<? extends CoreFeature> type, PathMetadata metadata, PathInits inits) {
        super(type, metadata, inits);
        this.analysisId = inits.isInitialized("analysisId") ? new QSingleAnalysis(forProperty("analysisId"), inits.get("analysisId")) : null;
    }

}

