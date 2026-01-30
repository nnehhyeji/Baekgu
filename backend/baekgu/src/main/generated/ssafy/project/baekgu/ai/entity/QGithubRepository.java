package ssafy.project.baekgu.ai.entity;

import static com.querydsl.core.types.PathMetadataFactory.*;

import com.querydsl.core.types.dsl.*;

import com.querydsl.core.types.PathMetadata;
import javax.annotation.processing.Generated;
import com.querydsl.core.types.Path;
import com.querydsl.core.types.dsl.PathInits;


/**
 * QGithubRepository is a Querydsl query type for GithubRepository
 */
@Generated("com.querydsl.codegen.DefaultEntitySerializer")
public class QGithubRepository extends EntityPathBase<GithubRepository> {

    private static final long serialVersionUID = 258054174L;

    private static final PathInits INITS = PathInits.DIRECT2;

    public static final QGithubRepository githubRepository = new QGithubRepository("githubRepository");

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final StringPath repoFullName = createString("repoFullName");

    public final StringPath repoName = createString("repoName");

    public final StringPath repoUrl = createString("repoUrl");

    public final QSingleAnalysis singleAnalysis;

    public final DateTimePath<java.time.LocalDateTime> updatedAt = createDateTime("updatedAt", java.time.LocalDateTime.class);

    public final ssafy.project.baekgu.user.entity.QUser user;

    public QGithubRepository(String variable) {
        this(GithubRepository.class, forVariable(variable), INITS);
    }

    public QGithubRepository(Path<? extends GithubRepository> path) {
        this(path.getType(), path.getMetadata(), PathInits.getFor(path.getMetadata(), INITS));
    }

    public QGithubRepository(PathMetadata metadata) {
        this(metadata, PathInits.getFor(metadata, INITS));
    }

    public QGithubRepository(PathMetadata metadata, PathInits inits) {
        this(GithubRepository.class, metadata, inits);
    }

    public QGithubRepository(Class<? extends GithubRepository> type, PathMetadata metadata, PathInits inits) {
        super(type, metadata, inits);
        this.singleAnalysis = inits.isInitialized("singleAnalysis") ? new QSingleAnalysis(forProperty("singleAnalysis"), inits.get("singleAnalysis")) : null;
        this.user = inits.isInitialized("user") ? new ssafy.project.baekgu.user.entity.QUser(forProperty("user")) : null;
    }

}

