package ssafy.project.baekgu.user.entity;

import static com.querydsl.core.types.PathMetadataFactory.*;

import com.querydsl.core.types.dsl.*;

import com.querydsl.core.types.PathMetadata;
import javax.annotation.processing.Generated;
import com.querydsl.core.types.Path;


/**
 * QBlackListUser is a Querydsl query type for BlackListUser
 */
@Generated("com.querydsl.codegen.DefaultEntitySerializer")
public class QBlackListUser extends EntityPathBase<BlackListUser> {

    private static final long serialVersionUID = -760714508L;

    public static final QBlackListUser blackListUser = new QBlackListUser("blackListUser");

    public final DateTimePath<java.time.LocalDateTime> blockedAt = createDateTime("blockedAt", java.time.LocalDateTime.class);

    public final StringPath email = createString("email");

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final NumberPath<Long> userId = createNumber("userId", Long.class);

    public final StringPath userIp = createString("userIp");

    public QBlackListUser(String variable) {
        super(BlackListUser.class, forVariable(variable));
    }

    public QBlackListUser(Path<? extends BlackListUser> path) {
        super(path.getType(), path.getMetadata());
    }

    public QBlackListUser(PathMetadata metadata) {
        super(BlackListUser.class, metadata);
    }

}

