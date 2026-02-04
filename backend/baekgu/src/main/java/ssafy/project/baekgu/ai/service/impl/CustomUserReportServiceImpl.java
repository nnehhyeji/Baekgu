package ssafy.project.baekgu.ai.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;
import ssafy.project.baekgu.ai.dto.request.AnalysisCallbackDto;
import ssafy.project.baekgu.ai.dto.request.CustomUserReportNameUpdateRequestDto;
import ssafy.project.baekgu.ai.dto.request.MultiAnalysisRequestDto;
import ssafy.project.baekgu.ai.dto.response.*;
import ssafy.project.baekgu.ai.entity.CustomUserReport;
import ssafy.project.baekgu.ai.entity.CustomUserReportAnalysisStatus;
import ssafy.project.baekgu.ai.entity.GithubRepository;
import ssafy.project.baekgu.ai.entity.SingleAnalysis;
import ssafy.project.baekgu.ai.repository.CustomUserReportRepository;
import ssafy.project.baekgu.ai.repository.GithubRepositoryRepo;
import ssafy.project.baekgu.ai.repository.SingleAnalysisRepository;
import ssafy.project.baekgu.ai.service.CustomUserReportService;
import ssafy.project.baekgu.auth.service.BlackListService;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.common.utils.PageInfo;
import ssafy.project.baekgu.common.utils.SortInfo;
import ssafy.project.baekgu.job.entity.JobPosting;
import ssafy.project.baekgu.job.entity.RecommendationReason;
import ssafy.project.baekgu.job.repository.JobBookmarkRepository;
import ssafy.project.baekgu.job.repository.JobPostingRepository;
import ssafy.project.baekgu.job.repository.RecommendationReasonRepository;
import ssafy.project.baekgu.user.entity.SocialAccount;
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.entity.UserRole;
import ssafy.project.baekgu.user.repository.SocialAccountRepository;
import ssafy.project.baekgu.user.repository.UserRepository;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class CustomUserReportServiceImpl implements CustomUserReportService {

    private final WebClient fastApiWebClient;

    private final JobPostingRepository jobPostingRepository;
    private final CustomUserReportRepository customUserReportRepository;
    private final UserRepository userRepository;
    private final JobBookmarkRepository jobBookmarkRepository;
    private final SocialAccountRepository socialAccountRepository;
    private final SingleAnalysisRepository singleAnalysisRepository;
    private final GithubRepositoryRepo githubRepositoryRepo;
    private final BlackListService blackListService;
    private final RecommendationReasonRepository recommendationReasonRepository;


    // 비 로그인 회원 - 단순 공고만 추출 -> 그냥DB에서 꺼내줌
    // 자사 로그인 회원 - 단순 공고만 추출 -> 그냥 DB에서 꺼내줌
    // GitHub사용자 [레포트 없음] - 단순 공고만 추출 -> 그냥 DB에서 꺼내줌
    // GitHub사용자 [레포트 있음] - 추천 공고 추출 -> FAST API 호출
    // GitHub사용자 [레포트 2개이상 있음] - 추천 공고 최신 레포트 기반으로 추출 -> FAST API 호출
    @Override
    @Transactional(readOnly = true)
    public RecommendJobPostingListResponseDto getRecommendedJobPostings(Long userId, Pageable pageable) {

        Set<Long> bookmarkedJobIds = (userId != null)
                ? jobBookmarkRepository.findBookmarkedJobPostingIdsByUserId(userId)
                : Collections.emptySet();

        Optional<CustomUserReport> latestReport = customUserReportRepository.findTopByUserIdOrderByCreatedAtDesc(userId);

        if (latestReport.isPresent() && latestReport.get().getBuildStatus() == CustomUserReportAnalysisStatus.COMPLETED) {
            Page<RecommendationReason> recommendationPage = recommendationReasonRepository.findRecommendationsByScore(userId, pageable);
            log.info("추천 공고 발생 유저 id:{}, 맞춤 공고 레포트 id:{}", userId, latestReport);
            if (!recommendationPage.isEmpty()) {
                log.info("🚀 정렬 체크 - 첫번째 점수: {}, 마지막 점수: {}",
                        recommendationPage.getContent().get(0).getScore(),
                        recommendationPage.getContent().get(recommendationPage.getContent().size()-1).getScore());
            }

            List<RecommendJobPostingResponseDto> dtoList = recommendationPage.getContent().stream()
                    .map(reason -> RecommendJobPostingResponseDto.of(
                            reason,
                            bookmarkedJobIds.contains(reason.getJobPosting().getId()) // 북마크 여부 판단
                    ))
                    .toList();

            return RecommendJobPostingListResponseDto.of(recommendationPage, dtoList);
        }

        Page<JobPosting> jobPostingPage = jobPostingRepository.findAll(pageable);

        List<RecommendJobPostingResponseDto> dtoList = jobPostingPage.getContent().stream()
                .map(job -> RecommendJobPostingResponseDto.of(
                        job,
                        bookmarkedJobIds.contains(job.getId())
                ))
                .toList();

        return RecommendJobPostingListResponseDto.of(jobPostingPage, dtoList);

    }

    @Override
    public Long triggerAnalysis(Long userId, MultiAnalysisRequestDto requestDto, MultipartFile portfolio) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("사용자를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

        SocialAccount socialAccount = socialAccountRepository.findByUserId(userId)
                .orElseThrow(() -> new CustomException("깃허브 사용자를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

        CustomUserReport report = CustomUserReport.builder()
                .customUserReportName(socialAccount.getUser().getNickname() + "_" + userId)
                .user(user)
                .build();
        customUserReportRepository.save(report);

        MultipartBodyBuilder builder = new MultipartBodyBuilder();

        builder.part("user_id", userId);
        builder.part("report_id", report.getId());
        builder.part("access_token", socialAccount.getGithubAccessToken());

        // [수정] 리스트를 통째로 보내지 않고, 하나씩 꺼내서 동일한 키로 추가
        if (requestDto.getOwnerList() != null) {
            for (String owner : requestDto.getOwnerList()) {
                builder.part("owner_list", owner);
            }
        }
        if (requestDto.getRepoList() != null) {
            for (String repo : requestDto.getRepoList()) {
                builder.part("repo_list", repo);
            }
        }
        if (requestDto.getUserInputList() != null) {
            for (String input : requestDto.getUserInputList()) {
                builder.part("user_input_list", input);
            }
        }
        if (requestDto.getPositionList() != null) {
            for (String position : requestDto.getPositionList()) {
                builder.part("position_list", position);
            }
        }
        if (requestDto.getFrameworkList() != null) {
            for (String framework : requestDto.getFrameworkList()) {
                builder.part("framework_list", framework);
            }
        }

//        addListPart(builder, "owner_list", requestDto.getOwnerList());
//        addListPart(builder, "repo_list", requestDto.getRepoList());
//        addListPart(builder, "user_input_list", requestDto.getUserInputList());
//        addListPart(builder, "position_list", requestDto.getPositionList());
//        addListPart(builder, "framework_list", requestDto.getFrameworkList());

        log.info("--------현재 입력된 프로젝트 정보들--------");
        log.info(requestDto.getOwnerList().toString());
        log.info(requestDto.getRepoList().toString());
        log.info(requestDto.getUserInputList().toString());
        log.info(requestDto.getPositionList().toString());
        log.info(requestDto.getFrameworkList().toString());

        // [수정] 파일 필드: 파일이 없을 때 ""를 보내면 FastAPI에서 타입 에러 발생함
        if (portfolio != null && !portfolio.isEmpty()) {
            builder.part("portfolio", portfolio.getResource())
                    .header("Content-Disposition", "form-data; name=\"portfolio\"; filename=\"" + portfolio.getOriginalFilename() + "\"");
        }

        // 4. FastAPI 호출 및 에러 로깅 강화
        fastApiWebClient.post()
                .uri("/fastapi/v1/recommandation/")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(BodyInserters.fromMultipartData(builder.build()))
                .retrieve()
                .toBodilessEntity()
                .doOnError(e -> log.error("❌ FastAPI 전송 실패: {}", e.getMessage())) // 네트워크 에러 감지
                .subscribe(
                        success -> log.info("✅ FastAPI 요청 전송 완료 (Report ID: {})", report.getId()),
                        error -> log.error("❌ FastAPI 구독 중 에러 발생: ", error)
                );

        return report.getId();
    }


    @Override
    @Transactional(readOnly = true)
    public CustomUserReportListResponseDto getCustomUserReportList(Long userId, Pageable pageable) {

        Page<CustomUserReport> reportPage = customUserReportRepository.findAllByUserId(userId, pageable);

        List<CustomUserReportSummaryResponseDto> summaryList = reportPage.getContent().stream()
                .map(CustomUserReportSummaryResponseDto::of)
                .toList();

        return CustomUserReportListResponseDto.of(reportPage, summaryList);
    }

    @Override
    public void deleteCustomUserReportById(Long userId, Long customUserReportId) {
        CustomUserReport customUserReport = customUserReportRepository.findById(customUserReportId).
                orElseThrow(() -> new CustomException("해당 레포트를 찾을 수 없습니다.", ErrorCode.BAD_REQUEST));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("사용자를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

        if (!userId.equals(customUserReport.getUser().getId())) {
            blackListService.reportInvalidAccess(user);
            throw new CustomException("본인의 레포트만 삭제할 수 있습니다.", ErrorCode.ACCESS_DENIED);
        }

        customUserReportRepository.delete(customUserReport);
    }

    @Override
    public CustomUserReportNameUpdateResponseDto updateCustomUserReportNameById(Long userId, Long customUserReportId, CustomUserReportNameUpdateRequestDto customUserReportNameUpdateRequestDto) {
        CustomUserReport report = customUserReportRepository.findById(customUserReportId)
                .orElseThrow(() -> new CustomException("리포트를 찾을 수 없습니다.", ErrorCode.INTERNAL_SERVER_ERROR));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("사용자를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

        if (!userId.equals(report.getUser().getId())) {
            blackListService.reportInvalidAccess(user);
            throw new CustomException("본인의 레포트만 수정할 수 있습니다.", ErrorCode.ACCESS_DENIED);
        }

        report.updateCustomUserReportName(customUserReportNameUpdateRequestDto.getUpdateReportName());

        return CustomUserReportNameUpdateResponseDto.builder()
                .customUserReportId(report.getId())
                .updateReportName(report.getCustomUserReportName())
                .build();

    }

    @Override
    public void updateProgressFromAi(AnalysisCallbackDto dto) {
        CustomUserReport report = customUserReportRepository.findById(dto.getReportId())
                .orElseThrow(() -> new CustomException("리포트를 찾을 수 없습니다.", ErrorCode.INTERNAL_SERVER_ERROR));

        if (dto.getBuildStatus() == CustomUserReportAnalysisStatus.COMPLETED) {
            report.completeAnalysis(
                    dto.getTargetRoles(),
                    dto.getUserIdentity(),
                    dto.getAnalysisId1(),
                    dto.getAnalysisId2(),
                    dto.getAnalysisId3()
            );

            saveGithubRepoLink(dto.getAnalysisId1(), report.getUser());
            saveGithubRepoLink(dto.getAnalysisId2(), report.getUser());
            saveGithubRepoLink(dto.getAnalysisId3(), report.getUser());
        } else {
            report.updateProgress(dto.getProgress(), dto.getBuildStatus());
        }

        customUserReportRepository.save(report);
    }

    @Override
    @Transactional(readOnly = true)
    public CustomUserReportStatusResponse getReportStatus(Long userId, Long reportId) {
        CustomUserReport report = customUserReportRepository.findById(reportId)
                .orElseThrow(() -> new CustomException("리포트를 찾을 수 없습니다.", ErrorCode.NOT_FOUND));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("사용자를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

        if (!report.getUser().getId().equals(userId)) {
            blackListService.reportInvalidAccess(user);
            throw new CustomException("조회 권한이 없습니다.", ErrorCode.ACCESS_DENIED);
        }

        return CustomUserReportStatusResponse.builder()
                .reportId(report.getId())
                .buildStatus(report.getBuildStatus())
                .progress(report.getProgress())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public CustomUserReportAnalysisReasonResponseDto getUserReportDetail(Long userId, Long reportId) {
        CustomUserReport report = customUserReportRepository.findById(reportId)
                .orElseThrow(() -> new CustomException("해당 리포트를 찾을 수 없습니다.", ErrorCode.NOT_FOUND));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("사용자를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

        if (!report.getUser().getId().equals(userId)) {
            blackListService.reportInvalidAccess(user);
            throw new CustomException("이 리포트에 접근할 권한이 없습니다.", ErrorCode.ACCESS_DENIED);
        }

        return CustomUserReportAnalysisReasonResponseDto.builder()
                .userIdentity(report.getUserIdentity())
                .build();
    }

    private void addListPart(MultipartBodyBuilder builder, String key, List<String> list) {
        if (list == null || list.isEmpty()) {
            builder.part(key, "");
        } else {
            list.forEach(value -> builder.part(key, value != null ? value : ""));
        }
    }


    private void saveGithubRepoLink(Long analysisId, User user) {
        if (analysisId == null) return;

        singleAnalysisRepository.findById(analysisId).ifPresent(analysis -> {
            GithubRepository githubRepo = GithubRepository.builder()
                    .user(user)
                    .singleAnalysis(analysis)
                    .repoName(analysis.getRepo())
                    .repoFullName(analysis.getOwner() + "/" + analysis.getRepo())
                    .repoUrl("https://github.com/" + analysis.getOwner() + "/" + analysis.getRepo())
                    .updatedAt(LocalDateTime.now())
                    .build();

            githubRepositoryRepo.save(githubRepo);
        });
    }
}

