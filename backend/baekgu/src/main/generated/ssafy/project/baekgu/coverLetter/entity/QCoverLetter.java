package ssafy.project.baekgu.coverLetter.entity;

import static com.querydsl.core.types.PathMetadataFactory.*;

import com.querydsl.core.types.dsl.*;

import com.querydsl.core.types.PathMetadata;
import javax.annotation.processing.Generated;
import com.querydsl.core.types.Path;
import com.querydsl.core.types.dsl.PathInits;


/**
 * QCoverLetter is a Querydsl query type for CoverLetter
 */
@Generated("com.querydsl.codegen.DefaultEntitySerializer")
public class QCoverLetter extends EntityPathBase<CoverLetter> {

    private static final long serialVersionUID = -1895230609L;

    private static final PathInits INITS = PathInits.DIRECT2;

    public static final QCoverLetter coverLetter = new QCoverLetter("coverLetter");

    public final StringPath coverLetterName = createString("coverLetterName");

    public final ListPath<CoverLetterQuestion, QCoverLetterQuestion> coverLetterQuestions = this.<CoverLetterQuestion, QCoverLetterQuestion>createList("coverLetterQuestions", CoverLetterQuestion.class, QCoverLetterQuestion.class, PathInits.DIRECT2);

    public final EnumPath<CoverLetterStatus> coverLetterStatus = createEnum("coverLetterStatus", CoverLetterStatus.class);

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final ssafy.project.baekgu.job.entity.QJobPosting jobPosting;

    public final DateTimePath<java.time.LocalDateTime> jobPostingCreatedAt = createDateTime("jobPostingCreatedAt", java.time.LocalDateTime.class);

    public final DateTimePath<java.time.LocalDateTime> jobPostingModifiedAt = createDateTime("jobPostingModifiedAt", java.time.LocalDateTime.class);

    public final ssafy.project.baekgu.user.entity.QUser user;

    public QCoverLetter(String variable) {
        this(CoverLetter.class, forVariable(variable), INITS);
    }

    public QCoverLetter(Path<? extends CoverLetter> path) {
        this(path.getType(), path.getMetadata(), PathInits.getFor(path.getMetadata(), INITS));
    }

    public QCoverLetter(PathMetadata metadata) {
        this(metadata, PathInits.getFor(metadata, INITS));
    }

    public QCoverLetter(PathMetadata metadata, PathInits inits) {
        this(CoverLetter.class, metadata, inits);
    }

    public QCoverLetter(Class<? extends CoverLetter> type, PathMetadata metadata, PathInits inits) {
        super(type, metadata, inits);
        this.jobPosting = inits.isInitialized("jobPosting") ? new ssafy.project.baekgu.job.entity.QJobPosting(forProperty("jobPosting")) : null;
        this.user = inits.isInitialized("user") ? new ssafy.project.baekgu.user.entity.QUser(forProperty("user")) : null;
    }

}

