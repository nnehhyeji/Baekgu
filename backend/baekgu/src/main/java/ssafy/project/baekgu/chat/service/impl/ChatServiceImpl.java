package ssafy.project.baekgu.chat.service.impl;

import java.time.LocalDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ssafy.project.baekgu.chat.dto.response.ChatRoomEventResponseDto;
import ssafy.project.baekgu.chat.dto.response.ChatRoomListResponseDto;
import ssafy.project.baekgu.chat.dto.response.ChatRoomResponseDto;
import ssafy.project.baekgu.chat.entity.ChatMember;
import ssafy.project.baekgu.chat.entity.ChatMessage;
import ssafy.project.baekgu.chat.entity.ChatRoom;
import ssafy.project.baekgu.chat.repository.ChatMemberRepository;
import ssafy.project.baekgu.chat.repository.ChatMessageRepository;
import ssafy.project.baekgu.chat.repository.ChatRoomRepository;
import ssafy.project.baekgu.chat.service.ChatService;
import ssafy.project.baekgu.chat.ws.ChatWsPublisher;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.job.entity.JobPosting;
import ssafy.project.baekgu.job.repository.JobPostingRepository;
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.repository.UserRepository;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatServiceImpl implements ChatService {

    private final UserRepository userRepository;
    private final JobPostingRepository jobPostingRepository;
    private final ChatRoomRepository chatRoomRepository;
    private final ChatMemberRepository chatMemberRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final ChatWsPublisher chatWsPublisher;

    @Override
    @Transactional
    public void joinChatRoom(Long userId, Long jobPostingId) {
        // 1) 유저/공고 존재 검증
        User user = getUser(userId);
        JobPosting jobPosting = getJobPosting(jobPostingId);

        // 2) 공고 채팅방 조회(없으면 생성)
        ChatRoom chatRoom = chatRoomRepository.findByJobPosting_Id(jobPostingId)
            .orElseGet(() -> chatRoomRepository.save(
                ChatRoom.builder()
                    .jobPosting(jobPosting)
                    .createdAt(LocalDateTime.now())
                    .build()
            ));

        // 3) 멤버십 조회
        ChatMember member = chatMemberRepository.findByUser_IdAndChatRoom_Id(userId, chatRoom.getId())
            .orElse(null);

        // 4) 신규 가입
        if (member == null) {
            chatMemberRepository.save(ChatMember.builder()
                .user(user)
                .chatRoom(chatRoom)
                .lastReadAt(LocalDateTime.now())
                .isParticipated(true)
                .unreadCount(0L)
                .build());
            return;
        }

        // 5) 이미 참여중이면 종료
        if (Boolean.TRUE.equals(member.getIsParticipated())) {
            return;
        }

        // 6) 재참여
        member.participate();
    }

    @Override
    @Transactional
    public void leaveChatRoom(Long userId, Long chatRoomId) {
        ChatMember member = chatMemberRepository.findByUser_IdAndChatRoom_Id(userId, chatRoomId)
            .orElse(null);

        // 없는 멤버이거나 이미 나간 상태면 종료
        if (member == null || Boolean.FALSE.equals(member.getIsParticipated())) {
            return;
        }

        member.leave();
    }

    @Override
    @Transactional(readOnly = true)
    public ChatRoomListResponseDto getChatRooms(Long userId) {
        // 1) 유저 존재 검증
        getUser(userId);

        // 2) 내 채팅방 목록 조회
        List<ChatRoomResponseDto> rooms = chatRoomRepository.findMyChatRooms(userId);

        return ChatRoomListResponseDto.from(rooms, (long) rooms.size());
    }

    @Override
    @Transactional
    public void markRead(Long userId, Long chatRoomId) {
        // 1) 멤버십 검증 + 참여중인지 확인
        ChatMember member = chatMemberRepository.findByUser_IdAndChatRoom_Id(userId, chatRoomId)
            .orElseThrow(() -> new CustomException("채팅방 멤버가 아닙니다.", ErrorCode.NOT_CHAT_MEMBER));

        if (Boolean.FALSE.equals(member.getIsParticipated())) {
            throw new CustomException("채팅방에 참여중이 아닙니다.", ErrorCode.NOT_CHAT_MEMBER);
        }

        // 2) unread=0 + lastReadAt 갱신 (DB)
        LocalDateTime now = LocalDateTime.now();
        chatMemberRepository.markRead(chatRoomId, userId, now);

        // 3) 목록 동기화용 마지막 메시지 조회
        ChatMessage last = chatMessageRepository.findTop1ByChatRoomIdOrderByIdDesc(chatRoomId).orElse(null);

        ChatRoomEventResponseDto event = new ChatRoomEventResponseDto(
            chatRoomId,
            last != null ? last.getId() : 0L,
            last != null ? last.getContent() : "",
            last != null ? last.getCreatedAt() : null,
            0L,
            null
        );

        // 4) 본인 목록 즉시 갱신 (WS)
        chatWsPublisher.publishRoomListEvent(userId, event);
    }

    // --------------------
    // private helpers
    // --------------------
    private User getUser(Long userId) {
        return userRepository.findById(userId)
            .orElseThrow(() -> new CustomException("user ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.USER_NOT_FOUND));
    }

    private JobPosting getJobPosting(Long jobPostingId) {
        return jobPostingRepository.findById(jobPostingId)
            .orElseThrow(() -> new CustomException("jobPosting ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.JOB_POSTING_NOT_FOUND));
    }
}
