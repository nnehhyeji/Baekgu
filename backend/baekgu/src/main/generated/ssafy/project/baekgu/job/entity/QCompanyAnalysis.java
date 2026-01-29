package ssafy.project.baekgu.job.entity;

import static com.querydsl.core.types.PathMetadataFactory.*;

import com.querydsl.core.types.dsl.*;

import com.querydsl.core.types.PathMetadata;
import javax.annotation.processing.Generated;
import com.querydsl.core.types.Path;
import com.querydsl.core.types.dsl.PathInits;


/**
 * QCompanyAnalysis is a Querydsl query type for CompanyAnalysis
 */
@Generated("com.querydsl.codegen.DefaultEntitySerializer")
public class QCompanyAnalysis extends EntityPathBase<CompanyAnalysis> {

    private static final long serialVersionUID = 1756987691L;

    private static final PathInits INITS = PathInits.DIRECT2;

    public static final QCompanyAnalysis companyAnalysis = new QCompanyAnalysis("companyAnalysis");

    public final StringPath companySummary = createString("companySummary");

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final QJobPosting jobPosting;

    public final StringPath recentTrend = createString("recentTrend");

    public QCompanyAnalysis(String variable) {
        this(CompanyAnalysis.class, forVariable(variable), INITS);
    }

    public QCompanyAnalysis(Path<? extends CompanyAnalysis> path) {
        this(path.getType(), path.getMetadata(), PathInits.getFor(path.getMetadata(), INITS));
    }

    public QCompanyAnalysis(PathMetadata metadata) {
        this(metadata, PathInits.getFor(metadata, INITS));
    }

    public QCompanyAnalysis(PathMetadata metadata, PathInits inits) {
        this(CompanyAnalysis.class, metadata, inits);
    }

    public QCompanyAnalysis(Class<? extends CompanyAnalysis> type, PathMetadata metadata, PathInits inits) {
        super(type, metadata, inits);
        this.jobPosting = inits.isInitialized("jobPosting") ? new QJobPosting(forProperty("jobPosting")) : null;
    }

}

