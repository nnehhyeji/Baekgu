package ssafy.project.baekgu.chat.ws;

import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ChatWsPublisher {

    private final SimpMessagingTemplate messagingTemplate;

    /**
     * 채팅방 내부 메시지 broadcast
     */
    public void publishRoomMessage(Long chatRoomId, Object payload) {
        messagingTemplate.convertAndSend(
            "/topic/chat/room/" + chatRoomId,
            payload
        );
    }

    /**
     * 채팅방 목록(개인별) 업데이트 이벤트
     */
    public void publishRoomListEvent(Long userId, Object payload) {
        messagingTemplate.convertAndSendToUser(
            String.valueOf(userId),
            "/queue/chat-rooms",
            payload
        );
    }
}
