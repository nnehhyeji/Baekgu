package ssafy.project.baekgu.ai.controller;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import reactor.netty.http.server.HttpServerRequest;
import ssafy.project.baekgu.ai.dto.response.GithubRepoResponseDto;
import ssafy.project.baekgu.ai.service.GithubService;
import ssafy.project.baekgu.auth.security.CustomUserDetails;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.common.advice.SuccessResponse;
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.repository.UserRepository;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/v1/git")
@RequiredArgsConstructor
public class GithubController {

    private final GithubService githubService;
    private final UserRepository userRepository;

    @GetMapping("/users/repositories")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse getMyRepositories(HttpServletRequest request) {
        String accessToken = request.getHeader("Authorization");
        log.info("깃허브 레포 조회 접근 token : {}", accessToken);
        List<GithubRepoResponseDto> repositories = githubService.getMyGithubRepositories(accessToken);
        return SuccessResponse.success("깃허브 레포지토리 목록 조회 성공", repositories);
    }
}
