package ssafy.project.baekgu.payment.entity;

import static com.querydsl.core.types.PathMetadataFactory.*;

import com.querydsl.core.types.dsl.*;

import com.querydsl.core.types.PathMetadata;
import javax.annotation.processing.Generated;
import com.querydsl.core.types.Path;
import com.querydsl.core.types.dsl.PathInits;


/**
 * QPromotionHistory is a Querydsl query type for PromotionHistory
 */
@Generated("com.querydsl.codegen.DefaultEntitySerializer")
public class QPromotionHistory extends EntityPathBase<PromotionHistory> {

    private static final long serialVersionUID = 728293192L;

    private static final PathInits INITS = PathInits.DIRECT2;

    public static final QPromotionHistory promotionHistory = new QPromotionHistory("promotionHistory");

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final EnumPath<PromotionCode> promotionCode = createEnum("promotionCode", PromotionCode.class);

    public final ssafy.project.baekgu.user.entity.QUser user;

    public QPromotionHistory(String variable) {
        this(PromotionHistory.class, forVariable(variable), INITS);
    }

    public QPromotionHistory(Path<? extends PromotionHistory> path) {
        this(path.getType(), path.getMetadata(), PathInits.getFor(path.getMetadata(), INITS));
    }

    public QPromotionHistory(PathMetadata metadata) {
        this(metadata, PathInits.getFor(metadata, INITS));
    }

    public QPromotionHistory(PathMetadata metadata, PathInits inits) {
        this(PromotionHistory.class, metadata, inits);
    }

    public QPromotionHistory(Class<? extends PromotionHistory> type, PathMetadata metadata, PathInits inits) {
        super(type, metadata, inits);
        this.user = inits.isInitialized("user") ? new ssafy.project.baekgu.user.entity.QUser(forProperty("user")) : null;
    }

}

