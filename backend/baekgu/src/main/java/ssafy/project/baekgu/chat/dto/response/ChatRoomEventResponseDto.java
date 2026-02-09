package ssafy.project.baekgu.chat.dto.response;

import java.time.LocalDateTime;

public record ChatRoomEventResponseDto(
    Long chatRoomId,
    Long lastMessageId,
    String content,
    LocalDateTime createdAt,
    Long unreadCount,
    Long memberCount
) {

}
