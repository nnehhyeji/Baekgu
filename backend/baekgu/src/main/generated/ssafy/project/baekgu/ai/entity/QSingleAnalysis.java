package ssafy.project.baekgu.ai.entity;

import static com.querydsl.core.types.PathMetadataFactory.*;

import com.querydsl.core.types.dsl.*;

import com.querydsl.core.types.PathMetadata;
import javax.annotation.processing.Generated;
import com.querydsl.core.types.Path;
import com.querydsl.core.types.dsl.PathInits;


/**
 * QSingleAnalysis is a Querydsl query type for SingleAnalysis
 */
@Generated("com.querydsl.codegen.DefaultEntitySerializer")
public class QSingleAnalysis extends EntityPathBase<SingleAnalysis> {

    private static final long serialVersionUID = -888453099L;

    private static final PathInits INITS = PathInits.DIRECT2;

    public static final QSingleAnalysis singleAnalysis = new QSingleAnalysis("singleAnalysis");

    public final StringPath collaborationStyle = createString("collaborationStyle");

    public final StringPath frameworks = createString("frameworks");

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final StringPath improvementSuggestions = createString("improvementSuggestions");

    public final StringPath language = createString("language");

    public final StringPath owner = createString("owner");

    public final StringPath projectSubject = createString("projectSubject");

    public final StringPath repo = createString("repo");

    public final ssafy.project.baekgu.user.entity.QUser user;

    public QSingleAnalysis(String variable) {
        this(SingleAnalysis.class, forVariable(variable), INITS);
    }

    public QSingleAnalysis(Path<? extends SingleAnalysis> path) {
        this(path.getType(), path.getMetadata(), PathInits.getFor(path.getMetadata(), INITS));
    }

    public QSingleAnalysis(PathMetadata metadata) {
        this(metadata, PathInits.getFor(metadata, INITS));
    }

    public QSingleAnalysis(PathMetadata metadata, PathInits inits) {
        this(SingleAnalysis.class, metadata, inits);
    }

    public QSingleAnalysis(Class<? extends SingleAnalysis> type, PathMetadata metadata, PathInits inits) {
        super(type, metadata, inits);
        this.user = inits.isInitialized("user") ? new ssafy.project.baekgu.user.entity.QUser(forProperty("user")) : null;
    }

}

