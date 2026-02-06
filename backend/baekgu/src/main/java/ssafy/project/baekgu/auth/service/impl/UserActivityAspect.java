package ssafy.project.baekgu.auth.service.impl;

import lombok.RequiredArgsConstructor;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Before;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import ssafy.project.baekgu.auth.security.CustomUserDetails;
import ssafy.project.baekgu.auth.service.BlackListService;
import ssafy.project.baekgu.user.entity.User;

@Aspect
@Component
@RequiredArgsConstructor
public class UserActivityAspect {

    private final BlackListService blackListService;

    // 모든 컨트롤러의 모든 메서드 실행 전 호출
    @Before("execution(* ssafy.project.baekgu..controller..*.*(..))")
    public void logActivity() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        // 인증 정보가 있고, 익명 사용자가 아닌 경우에만 수집
        if (authentication != null && authentication.isAuthenticated()
                && !(authentication instanceof AnonymousAuthenticationToken)) {

            Object principal = authentication.getPrincipal();

            if (principal instanceof CustomUserDetails userDetails) {
                // User 객체 조립 (BlackListService에 전달용)
                User user = User.builder()
                        .id(userDetails.getUserId())
                        .nickname(userDetails.getUsername())
                        .build();

                blackListService.logUserActivity(user);
            }
        }
    }
}
