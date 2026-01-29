package ssafy.project.baekgu.job.entity;

import static com.querydsl.core.types.PathMetadataFactory.*;

import com.querydsl.core.types.dsl.*;

import com.querydsl.core.types.PathMetadata;
import javax.annotation.processing.Generated;
import com.querydsl.core.types.Path;
import com.querydsl.core.types.dsl.PathInits;


/**
 * QJobPostingOCR is a Querydsl query type for JobPostingOCR
 */
@Generated("com.querydsl.codegen.DefaultEntitySerializer")
public class QJobPostingOCR extends EntityPathBase<JobPostingOCR> {

    private static final long serialVersionUID = 844416331L;

    private static final PathInits INITS = PathInits.DIRECT2;

    public static final QJobPostingOCR jobPostingOCR = new QJobPostingOCR("jobPostingOCR");

    public final StringPath careerLevel = createString("careerLevel");

    public final StringPath category = createString("category");

    public final StringPath companyName = createString("companyName");

    public final StringPath employmentType = createString("employmentType");

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final QJobPosting jobPosting;

    public final StringPath jobTitle = createString("jobTitle");

    public final StringPath location = createString("location");

    public final ListPath<String, StringPath> mainTasks = this.<String, StringPath>createList("mainTasks", String.class, StringPath.class, PathInits.DIRECT2);

    public final ListPath<String, StringPath> preferred = this.<String, StringPath>createList("preferred", String.class, StringPath.class, PathInits.DIRECT2);

    public final ListPath<String, StringPath> qualifications = this.<String, StringPath>createList("qualifications", String.class, StringPath.class, PathInits.DIRECT2);

    public final ListPath<String, StringPath> requiredSkills = this.<String, StringPath>createList("requiredSkills", String.class, StringPath.class, PathInits.DIRECT2);

    public QJobPostingOCR(String variable) {
        this(JobPostingOCR.class, forVariable(variable), INITS);
    }

    public QJobPostingOCR(Path<? extends JobPostingOCR> path) {
        this(path.getType(), path.getMetadata(), PathInits.getFor(path.getMetadata(), INITS));
    }

    public QJobPostingOCR(PathMetadata metadata) {
        this(metadata, PathInits.getFor(metadata, INITS));
    }

    public QJobPostingOCR(PathMetadata metadata, PathInits inits) {
        this(JobPostingOCR.class, metadata, inits);
    }

    public QJobPostingOCR(Class<? extends JobPostingOCR> type, PathMetadata metadata, PathInits inits) {
        super(type, metadata, inits);
        this.jobPosting = inits.isInitialized("jobPosting") ? new QJobPosting(forProperty("jobPosting")) : null;
    }

}

