package ssafy.project.baekgu.chat.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.chat.entity.ChatRoom;
import ssafy.project.baekgu.chat.repository.query.ChatRoomQueryRepository;

public interface ChatRoomRepository extends JpaRepository<ChatRoom, Long>, ChatRoomQueryRepository {
    Optional<ChatRoom> findByJobPosting_Id(Long jobPostingId);
}
