package ssafy.project.baekgu.chat.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.chat.entity.ChatMember;

public interface ChatMemberRepository extends JpaRepository<ChatMember, Long> {
    boolean existsByChatRoom_JobPosting_IdAndUser_IdAndIsParticipatedTrue(
        Long jobPostingId,
        Long userId
    );

    Optional<ChatMember> findByUser_IdAndChatRoom_Id(Long userId, Long chatRoomId);
}
