package ssafy.project.baekgu.ai.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import ssafy.project.baekgu.ai.dto.response.AnalysisGithubRepositoryListResponseDto;
import ssafy.project.baekgu.ai.dto.response.GithubRepoResponseDto;
import ssafy.project.baekgu.ai.service.GithubService;
import ssafy.project.baekgu.auth.security.CustomUserDetails;
import ssafy.project.baekgu.common.advice.SuccessResponse;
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
    public SuccessResponse getMyRepositories(
            @AuthenticationPrincipal CustomUserDetails customUserDetails
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        List<GithubRepoResponseDto> repositories = githubService.getMyGithubRepositories(userId);
        return SuccessResponse.success("깃허브 레포지토리 목록 조회 성공", repositories);
    }

    @GetMapping("/analysis/repositories")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse getAnalysisGitRepositories(
            @AuthenticationPrincipal CustomUserDetails customUserDetails
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        AnalysisGithubRepositoryListResponseDto analysisGithubRepositoryListResponseDto = githubService.getAnalysisGithubRepoList(userId);
        return SuccessResponse.success("깃허브 분석된 레포지토리 목록 조회 성공", analysisGithubRepositoryListResponseDto);
    }

}
