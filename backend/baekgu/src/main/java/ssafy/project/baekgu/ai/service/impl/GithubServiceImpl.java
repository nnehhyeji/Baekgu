package ssafy.project.baekgu.ai.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;
import ssafy.project.baekgu.ai.dto.response.AnalysisGithubRepositoryListResponseDto;
import ssafy.project.baekgu.ai.dto.response.AnalysisGithubRepositoryResponseDto;
import ssafy.project.baekgu.ai.dto.response.GithubRepoResponseDto;
import ssafy.project.baekgu.ai.entity.GithubRepository;
import ssafy.project.baekgu.ai.repository.GithubRepositoryRepo;
import ssafy.project.baekgu.ai.service.GithubService;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.user.entity.SocialAccount;
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.repository.SocialAccountRepository;

import java.util.List;

@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class GithubServiceImpl implements GithubService {

    private final WebClient webClient;
    private final SocialAccountRepository socialAccountRepository;
    private final GithubRepositoryRepo githubRepositoryRepo;

    @Override
    public List<GithubRepoResponseDto> getMyGithubRepositories(Long userId) {

        SocialAccount socialAccount = socialAccountRepository.findByUserId(userId)
                .orElseThrow(() -> new CustomException(
                        "소셜 로그인에 연동된 유저가 아닙니다.",
                        ErrorCode.USER_NOT_FOUND
                ));

        return webClient.get()
                .uri("https://api.github.com/user/repos?sort=updated&per_page=100")
                .header(HttpHeaders.AUTHORIZATION,
                        "Bearer " + socialAccount.getGithubAccessToken())
                .header(HttpHeaders.ACCEPT,
                        "application/vnd.github.v3+json")
                .retrieve()
                .bodyToFlux(GithubRepoResponseDto.class)
                .collectList()
                .block();
    }

    @Override
    public AnalysisGithubRepositoryListResponseDto getAnalysisGithubRepoList(Long userId) {

        List<GithubRepository> githubRepositories = githubRepositoryRepo.findAllByUserId(userId);

        List<AnalysisGithubRepositoryResponseDto> dtoList = githubRepositories.stream()
                .map(repo -> AnalysisGithubRepositoryResponseDto.builder()
                        .singleAnalysisId(repo.getSingleAnalysis().getId())
                        .repoFullName(repo.getRepoFullName())
                        .repoUrl(repo.getRepoUrl())
                        .build())
                .toList();

        return AnalysisGithubRepositoryListResponseDto.builder()
                .analysisGithubRepositoryList(dtoList)
                .build();
    }

}
