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

    public final StringPath cooperationPointContent = createString("cooperationPointContent");

    public final QCustomUserReport customUserReport;

    public final StringPath domain = createString("domain");

    public final ListPath<String, StringPath> frameworks = this.<String, StringPath>createList("frameworks", String.class, StringPath.class, PathInits.DIRECT2);

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final StringPath improvementPlan = createString("improvementPlan");

    public final ListPath<String, StringPath> languages = this.<String, StringPath>createList("languages", String.class, StringPath.class, PathInits.DIRECT2);

    public final ListPath<String, StringPath> libraries = this.<String, StringPath>createList("libraries", String.class, StringPath.class, PathInits.DIRECT2);

    public final StringPath mainPointContent = createString("mainPointContent");

    public final StringPath projectSummary = createString("projectSummary");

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
        this.customUserReport = inits.isInitialized("customUserReport") ? new QCustomUserReport(forProperty("customUserReport"), inits.get("customUserReport")) : null;
    }

}

