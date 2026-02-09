package ssafy.project.baekgu.ai.entity;

import static com.querydsl.core.types.PathMetadataFactory.*;

import com.querydsl.core.types.dsl.*;

import com.querydsl.core.types.PathMetadata;
import javax.annotation.processing.Generated;
import com.querydsl.core.types.Path;
import com.querydsl.core.types.dsl.PathInits;


/**
 * QCustomUserReport is a Querydsl query type for CustomUserReport
 */
@Generated("com.querydsl.codegen.DefaultEntitySerializer")
public class QCustomUserReport extends EntityPathBase<CustomUserReport> {

    private static final long serialVersionUID = 728333249L;

    private static final PathInits INITS = PathInits.DIRECT2;

    public static final QCustomUserReport customUserReport = new QCustomUserReport("customUserReport");

    public final NumberPath<Long> analysisId1 = createNumber("analysisId1", Long.class);

    public final NumberPath<Long> analysisId2 = createNumber("analysisId2", Long.class);

    public final NumberPath<Long> analysisId3 = createNumber("analysisId3", Long.class);

    public final EnumPath<CustomUserReportAnalysisStatus> buildStatus = createEnum("buildStatus", CustomUserReportAnalysisStatus.class);

    public final StringPath collaborationSkills = createString("collaborationSkills");

    public final StringPath coreSkills = createString("coreSkills");

    public final DateTimePath<java.time.LocalDateTime> createdAt = createDateTime("createdAt", java.time.LocalDateTime.class);

    public final StringPath customUserReportName = createString("customUserReportName");

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final NumberPath<Integer> progress = createNumber("progress", Integer.class);

    public final StringPath projectExperienceSummary = createString("projectExperienceSummary");

    public final StringPath strengthKeywords = createString("strengthKeywords");

    public final StringPath targetRoles = createString("targetRoles");

    public final ssafy.project.baekgu.user.entity.QUser user;

    public final StringPath userIdentity = createString("userIdentity");

    public QCustomUserReport(String variable) {
        this(CustomUserReport.class, forVariable(variable), INITS);
    }

    public QCustomUserReport(Path<? extends CustomUserReport> path) {
        this(path.getType(), path.getMetadata(), PathInits.getFor(path.getMetadata(), INITS));
    }

    public QCustomUserReport(PathMetadata metadata) {
        this(metadata, PathInits.getFor(metadata, INITS));
    }

    public QCustomUserReport(PathMetadata metadata, PathInits inits) {
        this(CustomUserReport.class, metadata, inits);
    }

    public QCustomUserReport(Class<? extends CustomUserReport> type, PathMetadata metadata, PathInits inits) {
        super(type, metadata, inits);
        this.user = inits.isInitialized("user") ? new ssafy.project.baekgu.user.entity.QUser(forProperty("user")) : null;
    }

}

