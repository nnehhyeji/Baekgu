package ssafy.project.baekgu.chat.dto.response;

import java.util.List;

public record ChatRoomListResponseDto(
    List<ChatRoomResponseDto> chatRoomResponseDtos,
    Long roomCount
) {
    public static ChatRoomListResponseDto from(
        List<ChatRoomResponseDto> chatRoomResponseDtos,
        Long roomCount
    ) {
        return new ChatRoomListResponseDto(chatRoomResponseDtos, roomCount);
    }
}
