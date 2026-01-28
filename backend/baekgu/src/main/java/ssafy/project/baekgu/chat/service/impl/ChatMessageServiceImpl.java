package ssafy.project.baekgu.chat.service.impl;

import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ssafy.project.baekgu.chat.dto.request.ChatMessageSendRequestDto;
import ssafy.project.baekgu.chat.dto.response.ChatMessageListReaponseDto;
import ssafy.project.baekgu.chat.dto.response.ChatMessageResponseDto;
import ssafy.project.baekgu.chat.entity.ChatMember;
import ssafy.project.baekgu.chat.entity.ChatMessage;
import ssafy.project.baekgu.chat.entity.ChatRoom;
import ssafy.project.baekgu.chat.repository.ChatMemberRepository;
import ssafy.project.baekgu.chat.repository.ChatMessageRepository;
import ssafy.project.baekgu.chat.repository.ChatRoomRepository;
import ssafy.project.baekgu.chat.service.ChatMessageService;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.repository.UserRepository;

import java.time.LocalDateTime;

@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class ChatMessageServiceImpl implements ChatMessageService  {

    private final UserRepository userRepository;
    private final ChatRoomRepository chatRoomRepository;
    private final ChatMemberRepository chatMemberRepository;
    private final ChatMessageRepository chatMessageRepository;

    @Override
    public ChatMessageResponseDto sendMessage(Long userId, ChatMessageSendRequestDto req) {

        if (req.getChatRoomId() == null) {
            throw new CustomException("chatRoomId가 비어있습니다.", ErrorCode.CHAT_ROOM_NOT_FOUND);
        }

        if (req.getContent() == null || req.getContent().isBlank()) {
            throw new CustomException("메시지 내용이 비어있습니다.", ErrorCode.MISSING_PARAMETER);
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("user ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.USER_NOT_FOUND));

        ChatRoom chatRoom = chatRoomRepository.findById(req.getChatRoomId())
                .orElseThrow(() -> new CustomException("chatRoom ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.CHAT_ROOM_NOT_FOUND));

        ChatMember member = chatMemberRepository.findByUser_IdAndChatRoom_Id(userId, chatRoom.getId())
                .orElseThrow(() -> new CustomException("채팅방 멤버가 아닙니다.", ErrorCode.ACCESS_DENIED));

        if (Boolean.FALSE.equals(member.getIsParticipated())) {
            throw new CustomException("채팅방에 참여중이 아닙니다.", ErrorCode.ACCESS_DENIED);
        }

        ChatMessage saved = chatMessageRepository.save(ChatMessage.builder()
                .chatRoom(chatRoom)
                .sender(user)
                .content(req.getContent().trim()) // 텍스트 앞뒤 공백 처리
                .createdAt(LocalDateTime.now())
                .build());

        return ChatMessageResponseDto.from(saved, chatRoom.getId());
    }

    @Override
    @Transactional(readOnly = true)
    public ChatMessageListReaponseDto getChatMessages(Long cursor, Long jobPostingId) {

        ChatRoom chatRoom = chatRoomRepository.findByJobPosting_Id(jobPostingId).orElse(null);

        // 해당 공고에 채팅방이 없는 경우
        if(chatRoom == null) return ChatMessageListReaponseDto.from(List.of(), null);

        Long chatRoomId = chatRoom.getId();

        List<ChatMessage> chatMessages = chatMessageRepository
            .findMessagesByCursor(chatRoomId, cursor, 40);

        List<ChatMessageResponseDto> chatMessageResponseDtos = new ArrayList<>();
        for(ChatMessage chatMessage : chatMessages) {
            chatMessageResponseDtos.add(ChatMessageResponseDto.from(chatMessage, chatRoomId));
        }

        Long nextCursor = null;
        if (!chatMessages.isEmpty()) {
            nextCursor = chatMessages.get(chatMessages.size() - 1).getId();
        }

        return ChatMessageListReaponseDto.from(chatMessageResponseDtos, nextCursor);
    }
}
