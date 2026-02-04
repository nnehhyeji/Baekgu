package ssafy.project.baekgu.coverLetter.entity;

import static com.querydsl.core.types.PathMetadataFactory.*;

import com.querydsl.core.types.dsl.*;

import com.querydsl.core.types.PathMetadata;
import javax.annotation.processing.Generated;
import com.querydsl.core.types.Path;
import com.querydsl.core.types.dsl.PathInits;


/**
 * QCoverLetterQuestion is a Querydsl query type for CoverLetterQuestion
 */
@Generated("com.querydsl.codegen.DefaultEntitySerializer")
public class QCoverLetterQuestion extends EntityPathBase<CoverLetterQuestion> {

    private static final long serialVersionUID = -1840327563L;

    private static final PathInits INITS = PathInits.DIRECT2;

    public static final QCoverLetterQuestion coverLetterQuestion = new QCoverLetterQuestion("coverLetterQuestion");

    public final QCoverLetter coverLetter;

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final NumberPath<Long> maxChars = createNumber("maxChars", Long.class);

    public final ListPath<PostingQuestionVersion, QPostingQuestionVersion> postingQuestionVersions = this.<PostingQuestionVersion, QPostingQuestionVersion>createList("postingQuestionVersions", PostingQuestionVersion.class, QPostingQuestionVersion.class, PathInits.DIRECT2);

    public final NumberPath<Long> questionNumber = createNumber("questionNumber", Long.class);

    public final StringPath questionText = createString("questionText");

    public QCoverLetterQuestion(String variable) {
        this(CoverLetterQuestion.class, forVariable(variable), INITS);
    }

    public QCoverLetterQuestion(Path<? extends CoverLetterQuestion> path) {
        this(path.getType(), path.getMetadata(), PathInits.getFor(path.getMetadata(), INITS));
    }

    public QCoverLetterQuestion(PathMetadata metadata) {
        this(metadata, PathInits.getFor(metadata, INITS));
    }

    public QCoverLetterQuestion(PathMetadata metadata, PathInits inits) {
        this(CoverLetterQuestion.class, metadata, inits);
    }

    public QCoverLetterQuestion(Class<? extends CoverLetterQuestion> type, PathMetadata metadata, PathInits inits) {
        super(type, metadata, inits);
        this.coverLetter = inits.isInitialized("coverLetter") ? new QCoverLetter(forProperty("coverLetter"), inits.get("coverLetter")) : null;
    }

}

