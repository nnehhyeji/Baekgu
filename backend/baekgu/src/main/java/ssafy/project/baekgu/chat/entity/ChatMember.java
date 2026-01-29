package ssafy.project.baekgu.chat.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;
import ssafy.project.baekgu.user.entity.User;

import java.time.LocalDateTime;

@Entity
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@EntityListeners(AuditingEntityListener.class)
@Table(
    name = "chat_members",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_chat_member_user_room",
            columnNames = {"user_id", "chat_room_id"}
        )
    }
)
public class ChatMember {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "chat_room_id", nullable = false)
    private ChatRoom chatRoom;

    @Column(name = "last_read_at")
    private LocalDateTime lastReadAt;

    @NotNull
    @Column(name = "unread_count", nullable = false)
    private Long unreadCount;

    @NotNull
    @Column(name = "is_participated", nullable = false)
    private Boolean isParticipated; // TINYINT 매핑

    public void participate() {
        this.isParticipated = true;
        this.lastReadAt = LocalDateTime.now();
        this.unreadCount = 0L;
    }

    public void leave() {
        this.isParticipated = false;
    }

    public void markReadNow() {
        this.unreadCount = 0L;
        this.lastReadAt = LocalDateTime.now();
    }

}
