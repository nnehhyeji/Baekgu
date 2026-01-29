package ssafy.project.baekgu.chat.dto.response;

public record ChatRoomResponseDto(
    Long chatRoomId,
    Long memberCount,
    Long unreadCount,
    JobPostingDto jobPostingDto,
    LastMessageDto lastMessageDto
) {

}
