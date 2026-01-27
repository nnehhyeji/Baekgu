package ssafy.project.baekgu.chat.service;

public interface ChatService {

    void joinChatRoom(Long userId, Long jobPostingId);

    void leaveChatRoom(Long userId, Long chatRoomId);
}
