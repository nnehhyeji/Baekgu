package ssafy.project.baekgu.job.entity;

import static com.querydsl.core.types.PathMetadataFactory.*;

import com.querydsl.core.types.dsl.*;

import com.querydsl.core.types.PathMetadata;
import javax.annotation.processing.Generated;
import com.querydsl.core.types.Path;
import com.querydsl.core.types.dsl.PathInits;


/**
 * QJobBookmark is a Querydsl query type for JobBookmark
 */
@Generated("com.querydsl.codegen.DefaultEntitySerializer")
public class QJobBookmark extends EntityPathBase<JobBookmark> {

    private static final long serialVersionUID = -650822715L;

    private static final PathInits INITS = PathInits.DIRECT2;

    public static final QJobBookmark jobBookmark = new QJobBookmark("jobBookmark");

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final QJobBookmarkFolder jobBookmarkFolder;

    public final QJobPosting jobPosting;

    public QJobBookmark(String variable) {
        this(JobBookmark.class, forVariable(variable), INITS);
    }

    public QJobBookmark(Path<? extends JobBookmark> path) {
        this(path.getType(), path.getMetadata(), PathInits.getFor(path.getMetadata(), INITS));
    }

    public QJobBookmark(PathMetadata metadata) {
        this(metadata, PathInits.getFor(metadata, INITS));
    }

    public QJobBookmark(PathMetadata metadata, PathInits inits) {
        this(JobBookmark.class, metadata, inits);
    }

    public QJobBookmark(Class<? extends JobBookmark> type, PathMetadata metadata, PathInits inits) {
        super(type, metadata, inits);
        this.jobBookmarkFolder = inits.isInitialized("jobBookmarkFolder") ? new QJobBookmarkFolder(forProperty("jobBookmarkFolder"), inits.get("jobBookmarkFolder")) : null;
        this.jobPosting = inits.isInitialized("jobPosting") ? new QJobPosting(forProperty("jobPosting")) : null;
    }

}

