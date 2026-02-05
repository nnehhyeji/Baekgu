package ssafy.project.baekgu.chat.config;

import static org.springframework.messaging.support.MessageBuilder.createMessage;

import java.util.List;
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
        StompHeaderAccessor acc = StompHeaderAccessor.wrap(message);
        if (acc.getCommand() == null) return message;

        StompCommand cmd = acc.getCommand();

        // ✅ 1) CONNECT: 로그인(JWT)만 통과
        if (cmd == StompCommand.CONNECT) {
            String authHeader = acc.getFirstNativeHeader("Authorization");

            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                throw new AccessDeniedException("WS CONNECT: Authorization header missing");
            }

            String token = authHeader.substring(7);

            try {
                jwtTokenProvider.isValidateToken(token);
                var claims = jwtTokenProvider.getClaims(token);

                String tokenType = claims.get("tokenType", String.class);
                if (!"access".equals(tokenType)) {
                    throw new AccessDeniedException("WS CONNECT: tokenType is not access");
                }

                Long userId = Long.parseLong(claims.getSubject());

                Map<String, Object> sessionAttrs = acc.getSessionAttributes();
                if (sessionAttrs == null) {
                    throw new AccessDeniedException("WS CONNECT: sessionAttributes is null");
                }
                sessionAttrs.put("userId", userId);

                // ✅ /user 라우팅(개인 큐) 위해 Principal 세팅
                var authentication =
                    new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                        String.valueOf(userId),
                        null,
                        List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_USER"))
                    );
                acc.setUser(authentication);

                log.info("[WS-CONNECT] userId={}, principal={}",
                    userId,
                    (acc.getUser() != null ? acc.getUser().getName() : "null")
                );

                // ✅ Principal이 Downstream(SimpUserRegistry)에 전달되도록 accessor 헤더가 포함된 새 메시지 반환
                return createMessage(message.getPayload(), acc.getMessageHeaders());

                /*log.info("[WS-CONNECT] userId={}, principal={}",
                    userId,
                    (acc.getUser() != null ? acc.getUser().getName() : "null")
                );

                return message; */
            } catch (AccessDeniedException e) {
                throw e;
            } catch (Exception e) {
                throw new AccessDeniedException("WS CONNECT: invalid token", e);
            }
        }

        // ✅ 2) SUBSCRIBE: 실시간 읽기는 누구나 가능(로그인한 유저라면)
        // -> 여기서 아무 제한도 걸지 않음

        // ✅ 3) SEND: 쓰기는 로그인 필수 (참여자 검증은 서비스에서)
        if (cmd == StompCommand.SEND) {
            Map<String, Object> sessionAttrs = acc.getSessionAttributes();
            Object v = (sessionAttrs == null) ? null : sessionAttrs.get("userId");
            if (v == null) {
                throw new AccessDeniedException("WS SEND: unauthorized (userId missing)");
            }
        }

        return message;
    }
}
