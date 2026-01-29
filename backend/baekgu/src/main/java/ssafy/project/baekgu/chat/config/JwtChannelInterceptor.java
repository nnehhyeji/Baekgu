package ssafy.project.baekgu.chat.config;

import java.util.Map;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Component;
import ssafy.project.baekgu.auth.service.jwt.JwtTokenProvider;

@Slf4j
@Component
@RequiredArgsConstructor
public class JwtChannelInterceptor implements ChannelInterceptor {
    private final JwtTokenProvider jwtTokenProvider;

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = org.springframework.messaging.support.MessageHeaderAccessor
                .getAccessor(message, StompHeaderAccessor.class);
        
        if (accessor == null) {
            // Accessor가 없는 경우 wrap (방어 코드)
             accessor = StompHeaderAccessor.wrap(message);
        }

        if (accessor.getCommand() == null)
            return message;

        StompCommand command = accessor.getCommand();

        // CONNECT 프레임에서 토큰 추출 및 userId 저장
        if (command == StompCommand.CONNECT) {
            String authHeader = accessor.getFirstNativeHeader("Authorization");

            // 헤더가 없거나, “Bearer …” 형태가 아니면 => 즉시 차단
            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                throw new AccessDeniedException("WS CONNECT: Authorization header missing");
            }

            // "Bearer "는 7글자라서 앞을 잘라 토큰만 남김
            String token = authHeader.substring(7);

            try {
                // 토큰 검증
                // 서명/만료 등을 검사 → 토큰이 정상인지 확인
                jwtTokenProvider.isValidateToken(token);
                // JWT 안의 payload(사용자 정보)를 꺼냄
                var claims = jwtTokenProvider.getClaims(token);

                // Access Token이 아니면 WebSocket 연결 인증에 쓰지 못하게 차단
                String tokenType = claims.get("tokenType", String.class);
                if (!"access".equals(tokenType)) {
                    throw new AccessDeniedException("WS CONNECT: tokenType is not access");
                }

                Long userId = Long.parseLong(claims.getSubject());

                Map<String, Object> sessionAttrs = accessor.getSessionAttributes();
                if (sessionAttrs == null) {
                    throw new AccessDeniedException("WS CONNECT: sessionAttributes is null");
                }
                sessionAttrs.put("userId", userId);

                // WebSocket Principal 설정 (convertAndSendToUser 동작을 위해 필수)
                // Principal.getName()이 userId 문자열과 같아야 함
                org.springframework.security.authentication.UsernamePasswordAuthenticationToken authentication =
                    new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                        String.valueOf(userId),
                        null,
                        java.util.List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_USER"))
                    );
                accessor.setUser(authentication);

                log.debug("WS CONNECT OK userId={}", userId);
            } catch (AccessDeniedException e) {
                throw e;
            } catch (Exception e) {
                throw new AccessDeniedException("WS CONNECT: invalid token", e);
            }
        }

        // 연결된 사용자만 SEND 허용 (최소 보안)
        if (command == StompCommand.SEND) {
            Map<String, Object> sessionAttrs = accessor.getSessionAttributes();
            Object v = (sessionAttrs == null) ? null : sessionAttrs.get("userId");
            if (v == null) {
                throw new AccessDeniedException("WS SEND: unauthorized (userId missing)");
            }
        }

        return message;

    }

}
