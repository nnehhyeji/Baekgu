package ssafy.project.baekgu.payment.entity;

import static com.querydsl.core.types.PathMetadataFactory.*;

import com.querydsl.core.types.dsl.*;

import com.querydsl.core.types.PathMetadata;
import javax.annotation.processing.Generated;
import com.querydsl.core.types.Path;
import com.querydsl.core.types.dsl.PathInits;


/**
 * QUserCredit is a Querydsl query type for UserCredit
 */
@Generated("com.querydsl.codegen.DefaultEntitySerializer")
public class QUserCredit extends EntityPathBase<UserCredit> {

    private static final long serialVersionUID = -1567901509L;

    private static final PathInits INITS = PathInits.DIRECT2;

    public static final QUserCredit userCredit = new QUserCredit("userCredit");

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final NumberPath<Long> remainingCount = createNumber("remainingCount", Long.class);

    public final ssafy.project.baekgu.user.entity.QUser user;

    public QUserCredit(String variable) {
        this(UserCredit.class, forVariable(variable), INITS);
    }

    public QUserCredit(Path<? extends UserCredit> path) {
        this(path.getType(), path.getMetadata(), PathInits.getFor(path.getMetadata(), INITS));
    }

    public QUserCredit(PathMetadata metadata) {
        this(metadata, PathInits.getFor(metadata, INITS));
    }

    public QUserCredit(PathMetadata metadata, PathInits inits) {
        this(UserCredit.class, metadata, inits);
    }

    public QUserCredit(Class<? extends UserCredit> type, PathMetadata metadata, PathInits inits) {
        super(type, metadata, inits);
        this.user = inits.isInitialized("user") ? new ssafy.project.baekgu.user.entity.QUser(forProperty("user")) : null;
    }

}

