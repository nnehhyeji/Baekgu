package ssafy.project.baekgu.job.entity;

import static com.querydsl.core.types.PathMetadataFactory.*;

import com.querydsl.core.types.dsl.*;

import com.querydsl.core.types.PathMetadata;
import javax.annotation.processing.Generated;
import com.querydsl.core.types.Path;


/**
 * QJobPosting is a Querydsl query type for JobPosting
 */
@Generated("com.querydsl.codegen.DefaultEntitySerializer")
public class QJobPosting extends EntityPathBase<JobPosting> {

    private static final long serialVersionUID = -2000906541L;

    public static final QJobPosting jobPosting = new QJobPosting("jobPosting");

    public final StringPath careerSiteUrl = createString("careerSiteUrl");

    public final EnumPath<CareerType> careerType = createEnum("careerType", CareerType.class);

    public final StringPath companyAnalysis = createString("companyAnalysis");

    public final StringPath companyImage = createString("companyImage");

    public final StringPath companyName = createString("companyName");

    public final EnumPath<CompanyType> companyType = createEnum("companyType", CompanyType.class);

    public final StringPath detailUrl = createString("detailUrl");

    public final DateTimePath<java.time.LocalDateTime> employmentEndDate = createDateTime("employmentEndDate", java.time.LocalDateTime.class);

    public final DateTimePath<java.time.LocalDateTime> employmentStartDate = createDateTime("employmentStartDate", java.time.LocalDateTime.class);

    public final EnumPath<EmploymentType> employmentType = createEnum("employmentType", EmploymentType.class);

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final NumberPath<Long> jasoseolId = createNumber("jasoseolId", Long.class);

    public final StringPath jobTitle = createString("jobTitle");

    public final StringPath recentTrend = createString("recentTrend");

    public final StringPath recruitImage = createString("recruitImage");

    public final StringPath recruitTitle = createString("recruitTitle");

    public final NumberPath<Long> viewCount = createNumber("viewCount", Long.class);

    public QJobPosting(String variable) {
        super(JobPosting.class, forVariable(variable));
    }

    public QJobPosting(Path<? extends JobPosting> path) {
        super(path.getType(), path.getMetadata());
    }

    public QJobPosting(PathMetadata metadata) {
        super(JobPosting.class, metadata);
    }

}

