package ssafy.project.baekgu.auth.service.impl;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import ssafy.project.baekgu.auth.service.BlackListService;
import ssafy.project.baekgu.auth.service.jwt.JwtTokenProvider;
import ssafy.project.baekgu.auth.service.jwt.RedisJwtService;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.common.utils.Commons;
import ssafy.project.baekgu.user.entity.BlackListUser;
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.repository.BlackListUserRepository;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class BlackListServiceImpl implements BlackListService {

    private final RedisJwtService redisJwtService;
    private final BlackListManager blackListManager;
    private final RedisTemplate<String, String> redisTemplate;
    private final BlackListUserRepository blackListUserRepository;

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void reportInvalidAccess(User user) {
        if (user == null || user.getId() == null) return;

        // 1. ID 기반 위반 카운트 키 설정 (IP 사용 중단)
        String key = Commons.VIOLATION_PREFIX + user.getId();
        Long count = redisTemplate.opsForValue().increment(key);

        MDC.put("user_nickname", user.getNickname());
        MDC.put("user_email", user.getEmail());
        MDC.put("violation_count", String.valueOf(count));

        // 2. 만료 시간 설정 (최초 위반 시)
        if (count != null && count == 1) {
            redisTemplate.expire(key, Commons.BAN_WINDOW_MINUTES, TimeUnit.MINUTES);
        }

        // 3. 로그 정보 준비
        String now = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
        ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        String requestUri = (attributes != null) ? attributes.getRequest().getRequestURI() : "UNKNOWN";

        // 4. 임계치 도달 시 즉시 차단 및 예외 발생
        if (count != null && count >= Commons.MAX_ATTEMPTS) {
            blackListManager.executeBlacklistSave(user.getId(), user.getEmail());
            throw new CustomException("차단된 사용자입니다. 관리자에게 문의하세요.", ErrorCode.FORBIDDEN);
        }

        // 5. 실시간 보안 로그 출력 (Slack 전송 대상)
        log.warn("""
                        🚨 [SECURITY VIOLATION DETECTED]
                        - Time     : {}
                        - API      : {}
                        - User PK  : {}
                        - Nickname : {}
                        - Email    : {}
                        - Count    : {}/{}
                        """,
                now, requestUri, user.getId(), user.getNickname(), user.getEmail(), count, Commons.MAX_ATTEMPTS);
    }

    @Override
    public boolean isBlocked(Long userId) {
        if (userId != null && blackListUserRepository.existsByUserId(userId)) return true;
        return false;
    }

}
