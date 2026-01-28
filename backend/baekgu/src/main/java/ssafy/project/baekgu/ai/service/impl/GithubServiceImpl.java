package ssafy.project.baekgu.ai.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;
import ssafy.project.baekgu.ai.dto.response.GithubRepoResponseDto;
import ssafy.project.baekgu.ai.service.GithubService;

import java.util.List;

@Service
@Transactional
@RequiredArgsConstructor
public class GithubServiceImpl implements GithubService {

    private final WebClient webClient;

    @Override
    public List<GithubRepoResponseDto> getMyGithubRepositories(String accessToken) {
        return webClient.get()
                .uri("https://api.github.com/user/repos?sort=updated&per_page=100")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                .header(HttpHeaders.ACCEPT, "application/vnd.github.v3+json")
                .retrieve()
                .bodyToFlux(GithubRepoResponseDto.class)
                .collectList()
                .block();
    }

}
