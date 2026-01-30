package ssafy.project.baekgu.ai.service;

import ssafy.project.baekgu.ai.dto.response.AnalysisGithubRepositoryListResponseDto;
import ssafy.project.baekgu.ai.dto.response.GithubRepoResponseDto;

import java.util.List;

public interface GithubService {

    List<GithubRepoResponseDto> getMyGithubRepositories(Long userId);

    AnalysisGithubRepositoryListResponseDto getAnalysisGithubRepoList(Long userId);
}
