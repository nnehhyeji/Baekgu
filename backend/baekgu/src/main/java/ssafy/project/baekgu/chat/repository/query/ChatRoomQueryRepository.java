package ssafy.project.baekgu.chat.repository.query;

import java.util.List;
import ssafy.project.baekgu.chat.dto.response.ChatRoomResponseDto;

public interface ChatRoomQueryRepository {

    List<ChatRoomResponseDto> findMyChatRooms(Long userId);

}
