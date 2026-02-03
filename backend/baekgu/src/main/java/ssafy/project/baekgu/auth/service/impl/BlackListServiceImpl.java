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

        String key = Commons.VIOLATION_PREFIX + user.getId();
        Long count = redisTemplate.opsForValue().increment(key);

        MDC.put("user_nickname", user.getNickname());
        MDC.put("user_email", user.getEmail());
        MDC.put("violation_count", String.valueOf(count));

        if (count != null && count == 1) {
            redisTemplate.expire(key, Commons.BAN_WINDOW_MINUTES, TimeUnit.MINUTES);
        }

        log.warn("[SECURITY VIOLATION] Status: [DETECTED], User: [{}], IP: [{}], URI: [{}], Count: [{}/{}]",
                user.getNickname(),
                MDC.get("user_ip"),
                MDC.get("request_uri"),
                count,
                Commons.MAX_ATTEMPTS);

        // 4. 임계치 도달 시 즉시 차단 및 예외 발생
        if (count != null && count >= Commons.MAX_ATTEMPTS) {
            blackListManager.executeBlacklistSave(user.getId(), user.getEmail());
            throw new CustomException("차단된 사용자입니다. 관리자에게 문의하세요.", ErrorCode.FORBIDDEN);
        }

    }

    @Override
    public boolean isBlocked(Long userId) {
        if (userId != null && blackListUserRepository.existsByUserId(userId)) return true;
        return false;
    }

}
