package ssafy.project.baekgu.auth.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import ssafy.project.baekgu.auth.dto.request.LocalLoginRequestDto;
import ssafy.project.baekgu.auth.dto.response.AuthResultDto;
import ssafy.project.baekgu.auth.security.CookieUtils;
import ssafy.project.baekgu.auth.security.CustomUserDetails;
import ssafy.project.baekgu.auth.service.AuthService;
import ssafy.project.baekgu.auth.service.jwt.JwtTokenProvider;
import ssafy.project.baekgu.common.advice.SuccessResponse;

import java.io.IOException;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    @Value("${github.client-id}")
    private String clientId;

    private final AuthService authService;
    private final JwtTokenProvider jwtTokenProvider;

    @PostMapping("/login")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse login(@RequestBody LocalLoginRequestDto requestDto, HttpServletRequest request, HttpServletResponse response) {
        AuthResultDto authResultDto = authService.login(requestDto, request, response);
        response.setHeader("Authorization", authResultDto.getAccessToken());
        CookieUtils.deleteTokenCookie(response); // 이미 RT 쿠키가 존재한다면 삭제
        CookieUtils.addTokenCookie(response, "refreshToken", authResultDto.getRefreshToken(), jwtTokenProvider.getRefreshTokenValidTime());

        return SuccessResponse.success("로그인에 성공했습니다.", authResultDto);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse logout(@AuthenticationPrincipal CustomUserDetails customUserDetails, HttpServletResponse response) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        authService.logout(userId);
        CookieUtils.deleteTokenCookie(response);
        return SuccessResponse.success("로그아웃에 성공했습니다.", null);
    }

    @GetMapping("/oauth/github")
    public void redirectToGithub(HttpServletResponse response) throws IOException {
        String url = "https://github.com/login/oauth/authorize?client_id=" + clientId
                + "&scope=user:email repo"; //
        response.sendRedirect(url);
    }

    @GetMapping("/oauth/github/callback")
<<<<<<< HEAD
    public SuccessResponse githubLogin(@RequestParam("code") String code, HttpServletRequest request, HttpServletResponse response) {
        // 서비스에서 GitHub 정보를 가져와 로그인/연동 처리
        AuthResultDto authResultDto = authService.oauthLogin("github", code, request, response);
=======
    public SuccessResponse githubLogin(@RequestParam("code") String code,
                                       HttpServletRequest request,
                                       HttpServletResponse response) {

        AuthResultDto authResultDto = authService.oauthLogin(
                "github", code, request, response, null);
>>>>>>> develop

        response.setHeader("Authorization", authResultDto.getAccessToken());
        CookieUtils.deleteTokenCookie(response);
        CookieUtils.addTokenCookie(response, "refreshToken",
                authResultDto.getRefreshToken(), jwtTokenProvider.getRefreshTokenValidTime());

        return SuccessResponse.success("GitHub 로그인에 성공했습니다.", authResultDto);
    }

    @GetMapping("/oauth/github/link")
    public SuccessResponse linkGithub(@RequestParam("code") String code,
                                      @AuthenticationPrincipal CustomUserDetails userDetails,
                                      HttpServletRequest request,
                                      HttpServletResponse response) {

        AuthResultDto authResultDto = authService.oauthLogin(
                "github", code, request, response, userDetails.getUserId());

        return SuccessResponse.success("GitHub 계정 연동에 성공했습니다.", authResultDto);
    }

}
