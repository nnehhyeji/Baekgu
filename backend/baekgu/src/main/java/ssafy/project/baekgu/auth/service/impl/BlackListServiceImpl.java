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
    private final JwtTokenProvider jwtTokenProvider;

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void reportInvalidAccess(User user) {
        if (user == null || user.getId() == null) return;

        ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        String clientIp = "N/A";
        String requestUri = "N/A";

        if (attributes != null) {
            HttpServletRequest request = attributes.getRequest();
            clientIp = getClientIp(request);
            requestUri = request.getRequestURI();
        }

        String key = Commons.VIOLATION_PREFIX + user.getId();
        Long count = redisTemplate.opsForValue().increment(key);

        MDC.put("user_nickname", user.getNickname());
        MDC.put("user_email", user.getEmail());
        MDC.put("violation_count", String.valueOf(count));
        MDC.put("user_ip", clientIp);
        MDC.put("request_uri", requestUri);

        if (count != null && count == 1) {
            redisTemplate.expire(key, Commons.BAN_WINDOW_MINUTES, TimeUnit.MINUTES);
        }

        log.warn("[SECURITY VIOLATION] Status: [DETECTED], User: [{}], IP: [{}], URI: [{}], Count: [{}/{}]",
                user.getNickname(),
                clientIp,
                requestUri,
                count,
                Commons.MAX_ATTEMPTS);

        if (count != null && count >= Commons.MAX_ATTEMPTS) {
            blackListManager.executeBlacklistSave(user.getId(), user.getEmail());
            throw new CustomException("차단된 사용자입니다. 관리자에게 문의하세요.", ErrorCode.FORBIDDEN);
        }
    }

    // 4. 현업용 IP 추출 메서드 추가
    private String getClientIp(HttpServletRequest request) {
        String ip = request.getHeader("X-Forwarded-For");
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getHeader("Proxy-Client-IP");
        }
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getHeader("WL-Proxy-Client-IP");
        }
        if (ip == null || ip.isEmpty() || "unknown".equalsIgnoreCase(ip)) {
            ip = request.getRemoteAddr();
        }
        return ip;
    }

    @Override
    public boolean isBlocked(Long userId) {
        if (userId != null && blackListUserRepository.existsByUserId(userId)) return true;
        return false;
    }

    @Override
    public void logUserActivity(User user) {
        if (user == null || user.getId() == null) return;

        ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        if (attributes != null) {
            HttpServletRequest request = attributes.getRequest();
            String clientIp = getClientIp(request);
            String requestUri = request.getRequestURI();

            // MDC 데이터 세팅 (이 데이터가 SlackLogService로 전달됨)
            MDC.put("user_nickname", user.getNickname());
            MDC.put("user_email", user.getEmail());
            MDC.put("user_ip", clientIp);
            MDC.put("request_uri", requestUri);
            MDC.put("violation_count", "정상접근"); // 일반 활동은 위반 횟수 없음

            // INFO 레벨로 출력 (SlackLogAppender가 INFO 이상을 수집하도록 설정했다면 슬랙으로 전송됨)
            log.info("[USER ACTIVITY] Nickname: {}, URI: {}, IP: {}",
                    user.getNickname(), requestUri, clientIp);
        }
    }
}
