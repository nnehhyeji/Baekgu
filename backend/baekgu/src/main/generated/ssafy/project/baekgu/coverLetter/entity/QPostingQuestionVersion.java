package ssafy.project.baekgu.coverLetter.entity;

import static com.querydsl.core.types.PathMetadataFactory.*;

import com.querydsl.core.types.dsl.*;

import com.querydsl.core.types.PathMetadata;
import javax.annotation.processing.Generated;
import com.querydsl.core.types.Path;
import com.querydsl.core.types.dsl.PathInits;


/**
 * QPostingQuestionVersion is a Querydsl query type for PostingQuestionVersion
 */
@Generated("com.querydsl.codegen.DefaultEntitySerializer")
public class QPostingQuestionVersion extends EntityPathBase<PostingQuestionVersion> {

    private static final long serialVersionUID = -788389250L;

    private static final PathInits INITS = PathInits.DIRECT2;

    public static final QPostingQuestionVersion postingQuestionVersion = new QPostingQuestionVersion("postingQuestionVersion");

    public final ListPath<String, StringPath> appealPoints = this.<String, StringPath>createList("appealPoints", String.class, StringPath.class, PathInits.DIRECT2);

    public final QCoverLetterQuestion coverLetterQuestion;

    public final DateTimePath<java.time.LocalDateTime> createdAt = createDateTime("createdAt", java.time.LocalDateTime.class);

    public final NumberPath<Long> currentChars = createNumber("currentChars", Long.class);

    public final NumberPath<Long> gitRepo = createNumber("gitRepo", Long.class);

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final DateTimePath<java.time.LocalDateTime> modifiedAt = createDateTime("modifiedAt", java.time.LocalDateTime.class);

    public final StringPath questionContent = createString("questionContent");

    public final NumberPath<Long> versionName = createNumber("versionName", Long.class);

    public QPostingQuestionVersion(String variable) {
        this(PostingQuestionVersion.class, forVariable(variable), INITS);
    }

    public QPostingQuestionVersion(Path<? extends PostingQuestionVersion> path) {
        this(path.getType(), path.getMetadata(), PathInits.getFor(path.getMetadata(), INITS));
    }

    public QPostingQuestionVersion(PathMetadata metadata) {
        this(metadata, PathInits.getFor(metadata, INITS));
    }

    public QPostingQuestionVersion(PathMetadata metadata, PathInits inits) {
        this(PostingQuestionVersion.class, metadata, inits);
    }

    public QPostingQuestionVersion(Class<? extends PostingQuestionVersion> type, PathMetadata metadata, PathInits inits) {
        super(type, metadata, inits);
        this.coverLetterQuestion = inits.isInitialized("coverLetterQuestion") ? new QCoverLetterQuestion(forProperty("coverLetterQuestion"), inits.get("coverLetterQuestion")) : null;
    }

}

