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
@Transactional
@RequiredArgsConstructor
public class ChatServiceImpl implements ChatService {

    private final UserRepository userRepository;
    private final JobPostingRepository jobPostingRepository;
    private final ChatRoomRepository chatRoomRepository;
    private final ChatMemberRepository chatMemberRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final ChatWsPublisher chatWsPublisher;

    @Override
    public void joinChatRoom(Long userId, Long jobPostingId) {

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new CustomException("user ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.USER_NOT_FOUND));

        JobPosting jobPosting = jobPostingRepository.findById(jobPostingId)
            .orElseThrow(() -> new CustomException("jobPosting ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.JOB_POSTING_NOT_FOUND));

        // 공고 채팅방 조회 / 없으면 생성
        ChatRoom chatRoom = chatRoomRepository
            .findByJobPosting_Id(jobPostingId)
            .orElseGet(() -> {
                ChatRoom newRoom = ChatRoom.builder()
                    .jobPosting(jobPosting)
                    .createdAt(LocalDateTime.now())
                    .build();
                return chatRoomRepository.save(newRoom);
            });

        // 유저가 채팅방에 참여한 기록이 있는 지 판단
        ChatMember chatMember = chatMemberRepository
            .findByUser_IdAndChatRoom_Id(userId, chatRoom.getId())
            .orElse(null);

        // 없으면 신규 가입
        if(chatMember == null) {
            chatMemberRepository.save(ChatMember.builder()
                .user(user)
                .chatRoom(chatRoom)
                .lastReadAt(LocalDateTime.now())
                .isParticipated(true)
                .unreadCount(0L)
                .build());

            return;
        }

        // 이미 참여중
        if (Boolean.TRUE.equals(chatMember.getIsParticipated())) return;

        // 재참여
        chatMember.participate();

    }

    @Override
    public void leaveChatRoom(Long userId, Long chatRoomId) {

        ChatMember chatMember = chatMemberRepository.findByUser_IdAndChatRoom_Id(userId, chatRoomId)
            .orElse(null);

        // 이미 없는 회원
        if(chatMember == null) return;
        if (Boolean.FALSE.equals(chatMember.getIsParticipated())) return;

        chatMember.leave();
    }

    @Override
    public ChatRoomListResponseDto getChatRooms(Long userId) {

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new CustomException("user ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.USER_NOT_FOUND));

        List<ChatRoomResponseDto> chatRoomResponseDtos = chatRoomRepository.findMyChatRooms(userId);

        return ChatRoomListResponseDto.from(chatRoomResponseDtos, (long) chatRoomResponseDtos.size());
    }


    @Override
    public void markRead(Long userId, Long chatRoomId) {

        ChatMember chatMember = chatMemberRepository.findByUser_IdAndChatRoom_Id(userId, chatRoomId)
            .orElseThrow(() -> new CustomException("채팅방 멤버가 아닙니다.", ErrorCode.NOT_CHAT_MEMBER ));

        if (Boolean.FALSE.equals(chatMember.getIsParticipated())) {
            throw new CustomException("채팅방에 참여중이 아닙니다.", ErrorCode.NOT_CHAT_MEMBER);
        }

        // unread=0 처리 (DB)
        chatMemberRepository.markRead(chatRoomId, userId, LocalDateTime.now());

        // 마지막 메시지(목록 동기화용)
        ChatMessage last = chatMessageRepository.findTop1ByChatRoomIdOrderByIdDesc(chatRoomId).orElse(null);

        ChatRoomEventResponseDto event = new ChatRoomEventResponseDto(
            chatRoomId,
            last != null ? last.getId() : 0L,
            last != null ? last.getContent() : "",
            last != null ? last.getCreatedAt() : null,
            0L,
            null
        );

        // 본인 목록 즉시 갱신
        chatWsPublisher.publishRoomListEvent(userId, event);

    }


}
