package ssafy.project.baekgu.auth.service;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import ssafy.project.baekgu.auth.dto.request.LocalLoginRequestDto;
import ssafy.project.baekgu.auth.dto.response.AuthResultDto;

public interface AuthService {

    AuthResultDto login(LocalLoginRequestDto localLoginRequestDto, HttpServletRequest request, HttpServletResponse response);

    AuthResultDto oauthLogin(String provider, String code, HttpServletRequest request, HttpServletResponse response);

    void logout(Long userId);

    void reportInvalidAccess(Long userId, String email, String ip);

    boolean isBlocked(Long userId, String email);

}
