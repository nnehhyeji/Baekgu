package ssafy.project.baekgu.job.entity;

import static com.querydsl.core.types.PathMetadataFactory.*;

import com.querydsl.core.types.dsl.*;

import com.querydsl.core.types.PathMetadata;
import javax.annotation.processing.Generated;
import com.querydsl.core.types.Path;
import com.querydsl.core.types.dsl.PathInits;


/**
 * QPostingQuestion is a Querydsl query type for PostingQuestion
 */
@Generated("com.querydsl.codegen.DefaultEntitySerializer")
public class QPostingQuestion extends EntityPathBase<PostingQuestion> {

    private static final long serialVersionUID = -526486534L;

    private static final PathInits INITS = PathInits.DIRECT2;

    public static final QPostingQuestion postingQuestion = new QPostingQuestion("postingQuestion");

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final QJobPosting jobPosting;

    public final NumberPath<Long> maxChars = createNumber("maxChars", Long.class);

    public final StringPath questionText = createString("questionText");

    public QPostingQuestion(String variable) {
        this(PostingQuestion.class, forVariable(variable), INITS);
    }

    public QPostingQuestion(Path<? extends PostingQuestion> path) {
        this(path.getType(), path.getMetadata(), PathInits.getFor(path.getMetadata(), INITS));
    }

    public QPostingQuestion(PathMetadata metadata) {
        this(metadata, PathInits.getFor(metadata, INITS));
    }

    public QPostingQuestion(PathMetadata metadata, PathInits inits) {
        this(PostingQuestion.class, metadata, inits);
    }

    public QPostingQuestion(Class<? extends PostingQuestion> type, PathMetadata metadata, PathInits inits) {
        super(type, metadata, inits);
        this.jobPosting = inits.isInitialized("jobPosting") ? new QJobPosting(forProperty("jobPosting")) : null;
    }

}

