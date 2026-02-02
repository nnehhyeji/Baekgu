package ssafy.project.baekgu.chat.config;

import jakarta.servlet.http.HttpSession;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.http.server.ServletServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;
import ssafy.project.baekgu.auth.service.jwt.JwtTokenProvider;

@Slf4j
@Component
@RequiredArgsConstructor
public class WebSocketHandshakeInterceptor implements HandshakeInterceptor {

    private final JwtTokenProvider jwtTokenProvider;

    @Override
    public boolean beforeHandshake(
        ServerHttpRequest request,
        ServerHttpResponse response,
        WebSocketHandler wsHandler,
        Map<String, Object> attributes
    ) throws Exception {
        log.info("[WS-Handshake] Starting handshake from {}", request.getRemoteAddress());

        // ServletRequest로 변환
        if (request instanceof ServletServerHttpRequest) {
            ServletServerHttpRequest servletRequest = (ServletServerHttpRequest) request;
            HttpSession session = servletRequest.getServletRequest().getSession(false);

            // Authorization 헤더에서 토큰 추출
            String authHeader = servletRequest.getServletRequest().getHeader("Authorization");
            String token = null;

            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                token = authHeader.substring(7);
            }

            // 쿼리 파라미터에서 토큰 추출 (선택사항)
            if (token == null || token.isEmpty()) {
                String tokenParam = servletRequest.getServletRequest().getParameter("token");
                if (tokenParam != null && !tokenParam.isEmpty()) {
                    token = tokenParam;
                }
            }

            if (token != null) {
                log.info("[WS-Handshake] Token found in request.");
            } else {
                log.warn("[WS-Handshake] No token found in Handshake request (Header/Query).");
            }

            // HTTP 헤더에서 토큰이 있으면 userId 추출해서 sessionAttributes에 저장
            // (참고: @stomp/stompjs는 WebSocket handshake 시 HTTP 헤더를 설정하지 않으므로,
            //  대부분의 경우 이 부분은 실행되지 않음. 실제 인증은 JwtChannelInterceptor에서 처리)
            if (token != null && !token.isEmpty()) {
                try {
                    // 토큰 검증 및 만료 확인
                    jwtTokenProvider.isValidateToken(token);
                    var claims = jwtTokenProvider.getClaims(token);

                    // Access Token인지 확인
                    String tokenType = claims.get("tokenType", String.class);
                    if (tokenType != null && "access".equals(tokenType)) {
                        Long userId = Long.parseLong(claims.getSubject());

                        // sessionAttributes에 userId 저장
                        attributes.put("userId", userId);
                        log.info("[WS-Handshake] UserId {} extracted and added to attributes.", userId);
                    }
                } catch (Exception e) {
                    log.error("[WS-Handshake] Token validation failed during handshake: {}", e.getMessage());
                    // HTTP 헤더 토큰 검증 실패는 정상 (CONNECT 프레임에서 처리됨)
                }
            }

            // 연결 허용 (실제 인증은 JwtChannelInterceptor의 CONNECT 프레임에서 처리)
            return true;
        }

        return true;
    }

    @Override
    public void afterHandshake(
        ServerHttpRequest request,
        ServerHttpResponse response,
        WebSocketHandler wsHandler,
        Exception exception
    ) {
        // Handshake 완료 후 처리 (필요시)
        if (exception != null) {
            log.error("[WS-Handshake] Completed with errors: {}", exception.getMessage());
        } else {
            log.info("[WS-Handshake] Completed successfully.");
        }
    }

}
