package ssafy.project.baekgu.payment.entity;

import static com.querydsl.core.types.PathMetadataFactory.*;

import com.querydsl.core.types.dsl.*;

import com.querydsl.core.types.PathMetadata;
import javax.annotation.processing.Generated;
import com.querydsl.core.types.Path;
import com.querydsl.core.types.dsl.PathInits;


/**
 * QVirtualAccount is a Querydsl query type for VirtualAccount
 */
@Generated("com.querydsl.codegen.DefaultEntitySerializer")
public class QVirtualAccount extends EntityPathBase<VirtualAccount> {

    private static final long serialVersionUID = 491497273L;

    private static final PathInits INITS = PathInits.DIRECT2;

    public static final QVirtualAccount virtualAccount = new QVirtualAccount("virtualAccount");

    public final StringPath bank = createString("bank");

    public final StringPath customerName = createString("customerName");

    public final DateTimePath<java.time.LocalDateTime> dueDate = createDateTime("dueDate", java.time.LocalDateTime.class);

    public final NumberPath<Long> id = createNumber("id", Long.class);

    public final QPayment payment;

    public QVirtualAccount(String variable) {
        this(VirtualAccount.class, forVariable(variable), INITS);
    }

    public QVirtualAccount(Path<? extends VirtualAccount> path) {
        this(path.getType(), path.getMetadata(), PathInits.getFor(path.getMetadata(), INITS));
    }

    public QVirtualAccount(PathMetadata metadata) {
        this(metadata, PathInits.getFor(metadata, INITS));
    }

    public QVirtualAccount(PathMetadata metadata, PathInits inits) {
        this(VirtualAccount.class, metadata, inits);
    }

    public QVirtualAccount(Class<? extends VirtualAccount> type, PathMetadata metadata, PathInits inits) {
        super(type, metadata, inits);
        this.payment = inits.isInitialized("payment") ? new QPayment(forProperty("payment"), inits.get("payment")) : null;
    }

}

