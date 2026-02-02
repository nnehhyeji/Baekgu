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
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(message);
        
        if (accessor.getCommand() == null)
            return message;

        StompCommand command = accessor.getCommand();

        // CONNECT 프레임에서 토큰 추출 및 userId 저장
        if (command == StompCommand.CONNECT) {
            String authHeader = accessor.getFirstNativeHeader("Authorization");
            
            log.info("[WS-CONNECT] Attempting connection. AuthHeader Present: {}", (authHeader != null));

            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                log.error("[WS-CONNECT] Failed: Authorization header missing or invalid format. Header: {}", authHeader);
                throw new AccessDeniedException("WS CONNECT: Authorization header missing");
            }

            String token = authHeader.substring(7);

            try {
                jwtTokenProvider.isValidateToken(token);
                var claims = jwtTokenProvider.getClaims(token);

                String tokenType = claims.get("tokenType", String.class);
                if (!"access".equals(tokenType)) {
                    log.error("[WS-CONNECT] Failed: TokenType is not 'access'. Type: {}", tokenType);
                    throw new AccessDeniedException("WS CONNECT: tokenType is not access");
                }

                Long userId = Long.parseLong(claims.getSubject());
                Map<String, Object> sessionAttrs = accessor.getSessionAttributes();
                if (sessionAttrs == null) {
                    log.error("[WS-CONNECT] Failed: SessionAttributes is null");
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

                log.info("[WS-CONNECT] Success: User connected. userId={}", userId);
            } catch (AccessDeniedException e) {
                log.error("[WS-CONNECT] AccessDenied: {}", e.getMessage());
                throw e;
            } catch (Exception e) {
                log.error("[WS-CONNECT] Token validation failed: {}", e.getMessage(), e);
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
