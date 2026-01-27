package ssafy.project.baekgu.chat.dto.response;

public record JoinChatRoomResponseDto(boolean joined) {
    public enum JoinResult {
        JOINED,          // 신규 가입
        REJOINED,        // 재참여
        ALREADY_JOINED   // 이미 참여중
    }
}
