package ssafy.project.baekgu.chat.repository.query;

import static ssafy.project.baekgu.chat.entity.QChatMessage.chatMessage;

import com.querydsl.core.types.dsl.BooleanExpression;
import com.querydsl.jpa.impl.JPAQueryFactory;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;
import ssafy.project.baekgu.chat.entity.ChatMessage;

@Repository
@RequiredArgsConstructor
public class ChatMessageQueryRepositoryImpl implements ChatMessageQueryRepository {

    private final JPAQueryFactory query;

    @Override
    public List<ChatMessage> findMessagesByCursor(Long chatRoomId, Long cursor, int size) {
        return query
            .selectFrom(chatMessage)
            .where(
                chatMessage.chatRoom.id.eq(chatRoomId),
                cursorLt(cursor)
            )
            .orderBy(chatMessage.id.desc())   // 최신 → 과거 방향
            .limit(size)
            .fetch();
    }

    private BooleanExpression cursorLt(Long cursor) {
        return cursor == null ? null : chatMessage.id.lt(cursor);
    }
}
