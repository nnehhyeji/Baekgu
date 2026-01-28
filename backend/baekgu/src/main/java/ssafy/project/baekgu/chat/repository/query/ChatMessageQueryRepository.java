package ssafy.project.baekgu.chat.repository.query;

import java.util.List;
import ssafy.project.baekgu.chat.entity.ChatMessage;

public interface ChatMessageQueryRepository {
    List<ChatMessage> findMessagesByCursor(Long chatRoomId, Long cursor, int size);

}
