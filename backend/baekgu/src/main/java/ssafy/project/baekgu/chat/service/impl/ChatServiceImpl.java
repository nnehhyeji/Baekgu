package ssafy.project.baekgu.chat.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ssafy.project.baekgu.chat.service.ChatService;

@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class ChatServiceImpl implements ChatService {

    @Override
    public void joinChatRoom(Long userId, Long jobPostingId) {

        // 해당 공고에 대한 채팅방이 있는 지 확인

        // 없으면 생성

        // 해당 유저가 채팅방에 참여한 적이 있는 지 확인

        // 없으면 참여




    }
}
