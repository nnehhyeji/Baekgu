package ssafy.project.baekgu.auth.service.impl;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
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
@Transactional
@RestController
@RequiredArgsConstructor
public class BlackListServiceImpl implements BlackListService {

    private final RedisJwtService redisJwtService;
    private final JwtTokenProvider jwtTokenProvider;
    private final RedisTemplate<String, String> redisTemplate;
    private final BlackListUserRepository blackListUserRepository;

    @Override
    public void reportInvalidAccess(User user) {
        // 1. 현재 쓰레드의 Request 정보를 가져옴
        ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        if (attributes == null) return;
        HttpServletRequest request = attributes.getRequest();

        // 2. IP 및 URI 자동 추출
        String ip = jwtTokenProvider.getIpFromRequest(request);
        String requestUri = request.getRequestURI();

        // 3. 위반 카운트 키 설정 (User 객체가 null일 수 있는 상황 대비)
        String identifier = (user != null && user.getId() != null) ? String.valueOf(user.getId()) : "GUEST_" + ip;
        String key = Commons.VIOLATION_PREFIX + identifier;

        // 4. Redis 카운트 증가 및 만료 시간 설정
        Long count = redisTemplate.opsForValue().increment(key);

        if (count != null && count >= Commons.MAX_ATTEMPTS) {
            executeBlacklist(user != null ? user.getId() : null, user != null ? user.getEmail() : null, ip);
            throw new CustomException("차단된 사용자입니다. 관리자에게 문의하세요.", ErrorCode.FORBIDDEN);
        }

        if (count != null && count == 1) {
            redisTemplate.expire(key, Commons.BAN_WINDOW_MINUTES, TimeUnit.MINUTES);
        }

        // 5. 로그 출력을 위한 정보 정리
        String userPk = (user != null && user.getId() != null) ? String.valueOf(user.getId()) : "NONE";
        String nickname = (user != null) ? user.getNickname() : "GUEST";
        String email = (user != null) ? user.getEmail() : "N/A";
        String now = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));

        log.warn("""
        🚨 [SECURITY VIOLATION DETECTED]
        - Time     : {}
        - API      : {}
        - User PK  : {}
        - Nickname : {}
        - Email    : {}
        - Client IP: {}
        - Count    : {}/{}
        """,
                now, requestUri, userPk, nickname, email, ip, count, Commons.MAX_ATTEMPTS);

        // 6. 블랙리스트 실행
        if (count != null && count >= Commons.MAX_ATTEMPTS) {
            executeBlacklist(user != null ? user.getId() : null, email, ip);
        }
    }

    @Override
    public boolean isBlocked(Long userId, String email) {
        if (email != null && blackListUserRepository.existsByEmail(email)) return true;
        if (userId != null && blackListUserRepository.existsByUserId(userId)) return true;
        return false;
    }

    private void executeBlacklist(Long userId, String email, String ip) {
        BlackListUser blackListUser = BlackListUser.builder()
                .userId(userId)
                .email(email)
                .userIp(ip)
                .blockedAt(LocalDateTime.now())
                .build();

        blackListUserRepository.save(blackListUser);

        // 현재 로그인 중이라면 강제 로그아웃 (RT 삭제)
        if (userId != null) {
            redisJwtService.delete(userId);
        }

        log.warn("🚫 블랙리스트 등록 완료: UserID={}, Email={}", userId, email);
    }

}
