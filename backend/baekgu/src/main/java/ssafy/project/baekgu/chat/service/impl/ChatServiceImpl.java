package ssafy.project.baekgu.chat.service.impl;

import java.time.LocalDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ssafy.project.baekgu.chat.dto.response.ChatMessageListReaponseDto;
import ssafy.project.baekgu.chat.dto.response.ChatMessageResponseDto;
import ssafy.project.baekgu.chat.entity.ChatMember;
import ssafy.project.baekgu.chat.entity.ChatRoom;
import ssafy.project.baekgu.chat.repository.ChatMemberRepository;
import ssafy.project.baekgu.chat.repository.ChatMessageRepository;
import ssafy.project.baekgu.chat.repository.ChatRoomRepository;
import ssafy.project.baekgu.chat.service.ChatService;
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
}
