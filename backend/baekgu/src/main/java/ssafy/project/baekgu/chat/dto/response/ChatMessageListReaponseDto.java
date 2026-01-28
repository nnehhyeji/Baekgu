package ssafy.project.baekgu.chat.dto.response;

import java.util.List;

public record ChatMessageListReaponseDto(
    List<ChatMessageResponseDto> chatMessageResponseDtos,
    Long nextCursor
) {
    public static ChatMessageListReaponseDto from(
        List<ChatMessageResponseDto> chatMessageResponseDtos,
        Long nextCursor
    ) {
        return new ChatMessageListReaponseDto(chatMessageResponseDtos, nextCursor);
    }
}
