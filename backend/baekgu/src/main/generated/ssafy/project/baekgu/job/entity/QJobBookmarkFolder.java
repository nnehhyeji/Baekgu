package ssafy.project.baekgu.job.entity;

import static com.querydsl.core.types.PathMetadataFactory.*;

import com.querydsl.core.types.dsl.*;

import com.querydsl.core.types.PathMetadata;
import javax.annotation.processing.Generated;
import com.querydsl.core.types.Path;
import com.querydsl.core.types.dsl.PathInits;


/**
 * QJobBookmarkFolder is a Querydsl query type for JobBookmarkFolder
 */
@Generated("com.querydsl.codegen.DefaultEntitySerializer")
public class QJobBookmarkFolder extends EntityPathBase<JobBookmarkFolder> {

    private static final long serialVersionUID = -1609917293L;

    private static final PathInits INITS = PathInits.DIRECT2;

    public static final QJobBookmarkFolder jobBookmarkFolder = new QJobBookmarkFolder("jobBookmarkFolder");

    public final StringPath folderName = createString("folderName");

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final ssafy.project.baekgu.user.entity.QUser user;

    public QJobBookmarkFolder(String variable) {
        this(JobBookmarkFolder.class, forVariable(variable), INITS);
    }

    public QJobBookmarkFolder(Path<? extends JobBookmarkFolder> path) {
        this(path.getType(), path.getMetadata(), PathInits.getFor(path.getMetadata(), INITS));
    }

    public QJobBookmarkFolder(PathMetadata metadata) {
        this(metadata, PathInits.getFor(metadata, INITS));
    }

    public QJobBookmarkFolder(PathMetadata metadata, PathInits inits) {
        this(JobBookmarkFolder.class, metadata, inits);
    }

    public QJobBookmarkFolder(Class<? extends JobBookmarkFolder> type, PathMetadata metadata, PathInits inits) {
        super(type, metadata, inits);
        this.user = inits.isInitialized("user") ? new ssafy.project.baekgu.user.entity.QUser(forProperty("user")) : null;
    }

}

