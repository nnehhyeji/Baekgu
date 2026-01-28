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

    public static final QJobPostingOCR jobPostingOCR = new QJobPostingOCR("jobPostingOCR");

    public final StringPath careerLevel = createString("careerLevel");

    public final StringPath category = createString("category");

    public final StringPath companyName = createString("companyName");

    public final StringPath employmentType = createString("employmentType");

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final NumberPath<Long> jobPostingId = createNumber("jobPostingId", Long.class);

    public final StringPath jobTitle = createString("jobTitle");

    public final StringPath location = createString("location");

    public final ListPath<String, StringPath> mainTasks = this.<String, StringPath>createList("mainTasks", String.class, StringPath.class, PathInits.DIRECT2);

    public final ListPath<String, StringPath> preferred = this.<String, StringPath>createList("preferred", String.class, StringPath.class, PathInits.DIRECT2);

    public final ListPath<String, StringPath> qualifications = this.<String, StringPath>createList("qualifications", String.class, StringPath.class, PathInits.DIRECT2);

    public final ListPath<String, StringPath> requiredSkills = this.<String, StringPath>createList("requiredSkills", String.class, StringPath.class, PathInits.DIRECT2);

    public QJobPostingOCR(String variable) {
        super(JobPostingOCR.class, forVariable(variable));
    }

    public QJobPostingOCR(Path<? extends JobPostingOCR> path) {
        super(path.getType(), path.getMetadata());
    }

    public QJobPostingOCR(PathMetadata metadata) {
        super(JobPostingOCR.class, metadata);
    }

}

