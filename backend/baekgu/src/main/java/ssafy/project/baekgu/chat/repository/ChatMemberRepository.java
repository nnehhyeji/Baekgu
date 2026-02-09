package ssafy.project.baekgu.chat.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import ssafy.project.baekgu.chat.entity.ChatMember;

public interface ChatMemberRepository extends JpaRepository<ChatMember, Long> {
    boolean existsByChatRoom_JobPosting_IdAndUser_IdAndIsParticipatedTrue(
        Long jobPostingId,
        Long userId
    );

    Optional<ChatMember> findByUser_IdAndChatRoom_Id(Long userId, Long chatRoomId);

    List<ChatMember> findByChatRoom_IdAndIsParticipatedTrue(Long chatRoomId);

    /** sender 제외 참여자 unreadCount +1 (DB에서 한 번에 처리) */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        update ChatMember cm
           set cm.unreadCount = cm.unreadCount + 1
         where cm.chatRoom.id = :chatRoomId
           and cm.user.id <> :senderId
           and cm.isParticipated = true
    """)
    int increaseUnreadForOthers(@Param("chatRoomId") Long chatRoomId,
        @Param("senderId") Long senderId);

    /** 방 들어가면 unread 0 + lastReadAt 갱신 */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        update ChatMember cm
           set cm.unreadCount = 0,
               cm.lastReadAt = :now
         where cm.chatRoom.id = :chatRoomId
           and cm.user.id = :userId
           and cm.isParticipated = true
    """)
    int markRead(@Param("chatRoomId") Long chatRoomId,
        @Param("userId") Long userId,
        @Param("now") LocalDateTime now);
}
