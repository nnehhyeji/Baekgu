package ssafy.project.baekgu.auth.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import ssafy.project.baekgu.auth.service.jwt.RedisJwtService;
import ssafy.project.baekgu.user.entity.BlackListUser;
import ssafy.project.baekgu.user.repository.BlackListUserRepository;

import java.time.LocalDateTime;

@Slf4j
@Component
@RequiredArgsConstructor
public class BlackListManager {

    private final RedisJwtService redisJwtService;
    private final BlackListUserRepository blackListUserRepository;

    // 별도의 트랜잭션으로 확실히 저장하고 커밋함
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void executeBlacklistSave(Long userId, String email) {
        BlackListUser blackListUser = BlackListUser.builder()
                .userId(userId)
                .email(email)
                .blockedAt(LocalDateTime.now())
                .build();
        blackListUserRepository.save(blackListUser);
        if (userId != null) redisJwtService.delete(userId);
        log.warn("🚫 블랙리스트 등록 완료: UserID={}, Email={}", userId, email);
    }
}