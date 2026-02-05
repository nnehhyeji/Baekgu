package ssafy.project.baekgu.auth.service.jwt;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class MdcFilter extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String uri = request.getRequestURI();
        // 로그에 남길 컨텍스트 저장
        if (uri != null && !uri.startsWith("/ws")) {
            MDC.put("request_uri", uri);
            MDC.put("user_ip", request.getRemoteAddr());
        }
        try {
            filterChain.doFilter(request, response);
        } finally {
            MDC.clear(); // 요청 종료 후 정리
        }
    }
}