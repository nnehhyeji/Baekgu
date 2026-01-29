package ssafy.project.baekgu.chat.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.chat.entity.ChatMessage;
import ssafy.project.baekgu.chat.repository.query.ChatMessageQueryRepository;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long>,
    ChatMessageQueryRepository {
    Optional<ChatMessage> findTop1ByChatRoomIdOrderByIdDesc(Long chatRoomId);
}
