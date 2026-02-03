package ssafy.project.baekgu.ai.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;
import ssafy.project.baekgu.ai.dto.request.AnalysisCallbackDto;
import ssafy.project.baekgu.ai.dto.request.CustomUserReportNameUpdateRequestDto;
import ssafy.project.baekgu.ai.dto.request.MultiAnalysisRequestDto;
import ssafy.project.baekgu.ai.dto.response.*;
import ssafy.project.baekgu.ai.entity.CustomUserReport;
import ssafy.project.baekgu.ai.entity.CustomUserReportAnalysisStatus;
import ssafy.project.baekgu.ai.entity.GithubRepository;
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
import ssafy.project.baekgu.job.repository.JobBookmarkRepository;
import ssafy.project.baekgu.job.repository.JobPostingRepository;
import ssafy.project.baekgu.user.entity.SocialAccount;
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.entity.UserRole;
import ssafy.project.baekgu.user.repository.SocialAccountRepository;
import ssafy.project.baekgu.user.repository.UserRepository;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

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


    // 비 로그인 회원 - 단순 공고만 추출 -> 그냥DB에서 꺼내줌
    // 자사 로그인 회원 - 단순 공고만 추출 -> 그냥 DB에서 꺼내줌
    // GitHub사용자 [레포트 없음] - 단순 공고만 추출 -> 그냥 DB에서 꺼내줌
    // GitHub사용자 [레포트 있음] - 추천 공고 추출 -> FAST API 호출
    // GitHub사용자 [레포트 2개이상 있음] - 추천 공고 최신 레포트 기반으로 추출 -> FAST API 호출
    @Override
    public RecommendJobPostingListResponseDto getRecommendedJobPostings(Long userId, Long reportId, Pageable pageable) {

        List<Long> targetJasoseolIds = Collections.emptyList();
        boolean isAiTarget = false;

        if (userId != null) {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new CustomException("해당 유저를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

            if (UserRole.GIT_USER.equals(user.getUserRole())) {

                if (reportId == null) {
                    reportId = customUserReportRepository.findFirstByUserIdOrderByCreatedAtDesc(userId)
                            .map(CustomUserReport::getId)
                            .orElse(null);
                }

                if (reportId != null) {
                    isAiTarget = true;
                }
            }
        }

        if (isAiTarget) {
            targetJasoseolIds = callFastApiForRecommendation(reportId);
        }

        Page<JobPosting> pageResult;
        List<JobPosting> finalContents;

        if (!targetJasoseolIds.isEmpty()) {
            List<JobPosting> allRecommended = jobPostingRepository.findAllByJasoseolIdInWithOrder(targetJasoseolIds);

            int start = (int) pageable.getOffset();
            int end = Math.min((start + pageable.getPageSize()), allRecommended.size());

            if (start > allRecommended.size()) {
                finalContents = Collections.emptyList();
            } else {
                finalContents = allRecommended.subList(start, end);
            }
            pageResult = new PageImpl<>(finalContents, pageable, allRecommended.size());
        } else {
            pageResult = jobPostingRepository.findAll(pageable);
            finalContents = pageResult.getContent();
        }

        List<Long> bookmarkedIds = Collections.emptyList();
        if (userId != null && !finalContents.isEmpty()) {
            List<Long> jobIds = finalContents.stream().map(JobPosting::getId).toList();
            bookmarkedIds = jobBookmarkRepository.findBookmarkedJobIds(userId, jobIds);
        }

        Set<Long> bookmarkedSet = new HashSet<>(bookmarkedIds);

        return RecommendJobPostingListResponseDto.builder()
                .pageInfo(PageInfo.of(pageResult))
                .sortInfo(SortInfo.of(pageResult))
                // 2. convertToDto 호출 시 북마크 여부 전달
                .bookmarks(finalContents.stream()
                        .map(job -> convertToDto(job, bookmarkedSet.contains(job.getId())))
                        .toList())
                .build();
    }

    @Override
    public Long triggerAnalysis(Long userId, MultiAnalysisRequestDto requestDto) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("사용자를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

        if (!user.getUserRole().equals(UserRole.GIT_USER)) {
            blackListService.reportInvalidAccess(user);
            throw new CustomException("GITHUB 연동 사용자만 이용할 수 있습니다.", ErrorCode.IS_NOT_GITHUB_USER);
        }

        SocialAccount socialAccount = socialAccountRepository.findByUserId(userId)
                .orElseThrow(() -> new CustomException("깃허브 사용자를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

        CustomUserReport report = CustomUserReport.builder()
                .customUserReportName(socialAccount.getUser().getNickname() + "_" + userId)
                .user(user)
                .build();
        customUserReportRepository.save(report); // 일단 초기값들만 저장,

        MultiAnalysisRequestDto finalDto = MultiAnalysisRequestDto.of(
                userId,
                socialAccount.getGithubAccessToken(),
                requestDto,
                report.getId()
        );

        fastApiWebClient.post()
                .uri("/fastapi/v1/recommandation/")
                .bodyValue(finalDto)
                .retrieve()
                .toBodilessEntity()
                .subscribe();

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
                    dto.getCoreSkills(),
                    dto.getProjectExperienceSummary(),
                    dto.getStrengthKeywords(),
                    dto.getCollaborationSkills(),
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

    private List<Long> callFastApiForRecommendation(Long reportId) {
        try {
            ForUserJobPostingResponseDto responseDto = fastApiWebClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/아직미정")
                            .queryParam("reportId", reportId)
                            .build())
                    .retrieve()
                    .bodyToMono(ForUserJobPostingResponseDto.class)
                    .timeout(Duration.ofSeconds(5)) // -> 나중에 트래픽 체크해서 몇초할지 체크
                    .block();
            return (reportId != null) ? responseDto.jasoseolIds() : Collections.emptyList();
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    private RecommendJobPostingResponseDto convertToDto(JobPosting job, boolean isBookmarked) {
        return RecommendJobPostingResponseDto.builder()
                .jobPostingId(job.getId())
                .companyName(job.getCompanyName())
                .companyImage(job.getCompanyImage())
                .recruitTitle(job.getRecruitTitle())
                .jobTitle(job.getJobRole())
                .employmentType(job.getEmploymentType())
                .employmentStartDate(job.getEmploymentStartDate())
                .employmentEndDate(job.getEmploymentEndDate())
                .isBookmarked(isBookmarked)
                .build();
    }

    private void saveGithubRepoLink(Long analysisId, User user) {
        if (analysisId == null) return;

        // SingleAnalysis에서 정보를 가져와 GithubRepository 생성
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

