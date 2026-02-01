/**
 * 채팅방 목록용 시간 포맷팅
 * 오늘이면 시간(24시간제), 아니면 날짜(M월 d일) 표시
 */
export const formatChatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();

    if (date.toDateString() === now.toDateString()) {
        return date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
    }
    return date.toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });
};

/**
 * 채팅 메시지용 시간 포맷팅
 * 오전/오후 hh:mm 형식
 */
export const formatMessageTime = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: true });
};
