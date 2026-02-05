package ssafy.project.baekgu.coverLetter.service.impl;

import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ssafy.project.baekgu.auth.service.BlackListService;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.coverLetter.dto.request.CoverLetterAiGenerateRequestDto;
import ssafy.project.baekgu.coverLetter.dto.request.AnswerContentUpdateRequestDto;
import ssafy.project.baekgu.coverLetter.dto.response.AnswerContentResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.AnswerVersionDetailResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.AnswerVersionListResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.AnswerVersionResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.QuestionDetailResponseDto;
import ssafy.project.baekgu.coverLetter.repository.PostingQuestionVersionRepository;
import ssafy.project.baekgu.coverLetter.entity.PostingQuestionVersion;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterListResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterNameUpdateResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterStatusUpdateResponseDto;
import ssafy.project.baekgu.ai.repository.GithubRepositoryRepo;

import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterAiResponseDto;
import ssafy.project.baekgu.coverLetter.entity.CoverLetter;
import ssafy.project.baekgu.coverLetter.entity.CoverLetterQuestion;
import ssafy.project.baekgu.coverLetter.entity.CoverLetterStatus;
import ssafy.project.baekgu.coverLetter.repository.CoverLetterQuestionRepository;
import ssafy.project.baekgu.coverLetter.repository.CoverLetterRepository;
import ssafy.project.baekgu.coverLetter.service.CoverLetterService;
import ssafy.project.baekgu.job.entity.JobPosting;
import ssafy.project.baekgu.job.entity.PostingQuestion;
import ssafy.project.baekgu.job.repository.JobPostingRepository;
import ssafy.project.baekgu.job.repository.PostingQuestionRepository;
import ssafy.project.baekgu.payment.entity.UserCredit;
import ssafy.project.baekgu.payment.repository.UserCreditRepository;
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.repository.SocialAccountRepository;
import ssafy.project.baekgu.user.repository.UserRepository;
import ssafy.project.baekgu.ai.repository.CustomUserReportRepository;
import ssafy.project.baekgu.coverLetter.dto.request.FastApiCoverLetterRequestDto;
import ssafy.project.baekgu.coverLetter.dto.request.FastApiCoverLetterReviseRequestDto;
import ssafy.project.baekgu.coverLetter.dto.response.FastApiCoverLetterFirstResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.FastApiCoverLetterReviseResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.FastApiCoverLetterReviseResponseWrapper;
import ssafy.project.baekgu.coverLetter.dto.response.FastApiCoverLetterResponseWrapper;
import org.springframework.web.reactive.function.client.WebClient;

@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class CoverLetterServiceImpl implements CoverLetterService {

    private final UserRepository userRepository;
    private final BlackListService blackListService;
    private final CoverLetterRepository coverLetterRepository;
    private final CoverLetterQuestionRepository coverLetterQuestionRepository;
    private final SocialAccountRepository socialAccountRepository;
    private final JobPostingRepository jobPostingRepository;
    private final PostingQuestionRepository postingQuestionRepository;
    private final PostingQuestionVersionRepository postingQuestionVersionRepository;
    private final GithubRepositoryRepo githubRepositoryRepo;
    private final CustomUserReportRepository customUserReportRepository;
    private final WebClient webClient;
    private final UserCreditRepository userCreditRepository;


    @Override
    public CoverLetterListResponseDto getMyCoverLetters(Long userId, String status, Pageable pageable) {

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new CustomException("user ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.USER_NOT_FOUND));

        Page<CoverLetterResponseDto> coverLetterPage = coverLetterRepository.findCoverLetterList(userId, status, pageable);
        return CoverLetterListResponseDto.from(coverLetterPage);
    }

    @Override
    public CoverLetterResponseDto createCoverLetter(Long userId, Long jobPostingId) {

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new CustomException("user ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.USER_NOT_FOUND));

        socialAccountRepository.findByUserId(userId)
            .orElseThrow(() -> new CustomException("연동된 깃허브 계정이 없습니다.", ErrorCode.IS_NOT_GITHUB_USER));

        JobPosting jobPosting = jobPostingRepository.findById(jobPostingId)
            .orElseThrow(() -> new CustomException("jobPosting ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.JOB_POSTING_NOT_FOUND));

        Optional<CoverLetter> existing =
            coverLetterRepository.findByUser_IdAndJobPosting_Id(userId, jobPostingId);

        if (existing.isPresent()) {
            throw new CustomException("이미 작성중인 자기소개서가 존재합니다.", ErrorCode.DUPLICATE_RESOURCE);
        }


        // 1) CoverLetter 생성 & 저장
        CoverLetter coverLetter = CoverLetter.builder()
            .user(user)
            .jobPosting(jobPosting)
            .coverLetterName(jobPosting.getCompanyName() + " - " + jobPosting.getJobRole()) // 자소서 이름 규칙
            .coverLetterStatus(CoverLetterStatus.WRITING)
            .build();

        CoverLetter savedCoverLetter = coverLetterRepository.save(coverLetter);

        // 2) PostingQuestion 조회 (QueryDSL)
        List<PostingQuestion> postingQuestions = postingQuestionRepository.findByJobPostingId(jobPostingId);

        // 3) CoverLetterQuestion으로 복사 생성
        AtomicLong seq = new AtomicLong(1);
        List<CoverLetterQuestion> coverLetterQuestions = postingQuestions.stream()
            .map(pq -> CoverLetterQuestion.builder()
                .coverLetter(savedCoverLetter)
                .questionText(pq.getQuestionText())
                .maxChars(pq.getMaxChars())
                .questionNumber(seq.getAndIncrement())  // 1,2,3...
                .build()
            )
            .toList();

        // 4) 일괄 저장
        coverLetterQuestionRepository.saveAll(coverLetterQuestions);

        return CoverLetterResponseDto.from(savedCoverLetter);
    }

    @Override
    public CoverLetterNameUpdateResponseDto updateCoverLetterName(Long userId, Long coverLetterId, String newName) {

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new CustomException("user ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.USER_NOT_FOUND));

        CoverLetter coverLetter =
            coverLetterRepository.findByIdAndUser_Id(coverLetterId, userId)
                .orElseThrow(() ->
                    new CustomException("해당 자소서가 존재하지 않거나, 수정 권한이 없습니다.",
                        ErrorCode.COVER_LETTER_FORBIDDEN)
                );

        coverLetter.rename(newName);

        return CoverLetterNameUpdateResponseDto.from(coverLetter.getCoverLetterName());
    }

    @Override
    public CoverLetterStatusUpdateResponseDto updateCoverLetterStatus(Long userId, Long coverLetterId,
        CoverLetterStatus newStatus) {

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new CustomException("user ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.USER_NOT_FOUND));

        CoverLetter coverLetter =
            coverLetterRepository.findByIdAndUser_Id(coverLetterId, userId)
                .orElseThrow(() ->
                    new CustomException("해당 자소서가 존재하지 않거나, 수정 권한이 없습니다.",
                        ErrorCode.COVER_LETTER_FORBIDDEN)
                );

        coverLetter.changeStatus(newStatus);

        return CoverLetterStatusUpdateResponseDto.from(coverLetter.getCoverLetterStatus());
    }

    @Override
    public void deleteCoverLetter(Long userId, Long coverLetterId) {

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new CustomException("user ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.USER_NOT_FOUND));

        CoverLetter coverLetter = coverLetterRepository.findByIdAndUser_Id(coverLetterId, userId)
            .orElseThrow(() -> new CustomException("해당 자소서가 존재하지 않거나, 삭제 권한이 없습니다.", ErrorCode.COVER_LETTER_FORBIDDEN));

        coverLetterRepository.delete(coverLetter);
    }

    @Override
    public CoverLetterAiResponseDto generateCoverLetterFirstByAi(Long userId, Long coverLetterId,
                                                                   Long questionId, CoverLetterAiGenerateRequestDto aiGenerate) {
        // 1. User Validation
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("user ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.USER_NOT_FOUND));

        // 2. GitHub Check (Optional verification, but good to have)
        socialAccountRepository.findByUserId(userId)
                .orElseThrow(() -> new CustomException("연동된 깃허브 계정이 없습니다.", ErrorCode.IS_NOT_GITHUB_USER));

        UserCredit userCredit = userCreditRepository.findByUserId(userId)
                .orElseThrow(() -> new CustomException("사용자의 크레딧을 찾을 수 없습니다.", ErrorCode.NOT_FOUND));

        // 더티 체킹
        userCredit.useCredit(2000L); // 자소서 초안 작성 2000 크레딧 소모

        // 3. Question & CoverLetter Validation
        CoverLetterQuestion clQuestion = coverLetterQuestionRepository.findById(questionId)
                .orElseThrow(() -> new CustomException("해당 자소서 문항이 존재하지 않습니다.", ErrorCode.QUESTION_NOT_FOUND));

        CoverLetter coverLetter = clQuestion.getCoverLetter();

        if (!coverLetter.getUser().getId().equals(userId)) {
            throw new CustomException("해당 자소서에 접근할 권한이 없습니다.", ErrorCode.COVER_LETTER_FORBIDDEN);
        }

        if (!coverLetter.getId().equals(coverLetterId)) {
            throw new CustomException("문항이 요청된 자소서에 속하지 않습니다.", ErrorCode.INVALID_PARAMETER);
        }

        // 4. JobPosting & PostingQuestion Logic
        JobPosting jobPosting = coverLetter.getJobPosting();
        PostingQuestion postingQuestion = postingQuestionRepository.findByJobPosting_IdAndQuestionText(jobPosting.getId(), clQuestion.getQuestionText())
                .orElseThrow(() -> new CustomException("원본 공고 문항을 찾을 수 없습니다.", ErrorCode.QUESTION_NOT_FOUND));

        // 5. Fetch Repo Info using SingleAnalysisId (for Response Data)
        Long analysisId = aiGenerate.getSingleAnalysisId();
        ssafy.project.baekgu.ai.entity.GithubRepository githubRepo = githubRepositoryRepo.findBySingleAnalysis_Id(analysisId)
            .orElseThrow(() -> new CustomException("해당 분석 결과와 연결된 깃허브 레포지토리를 찾을 수 없습니다.", ErrorCode.INVALID_PARAMETER));

        if (postingQuestionVersionRepository.existsByCoverLetterQuestion_IdAndGitRepo(questionId, githubRepo.getId())) {
            throw new CustomException("이미 해당 레포지토리로 생성된 초안이 존재합니다.", ErrorCode.DUPLICATE_RESOURCE);
        }

        // 6. External Python AI Call (/first)
        String uri = "/fastapi/v1/coverletter/first";
        FastApiCoverLetterRequestDto requestDto = new FastApiCoverLetterRequestDto(
            userId,
            jobPosting.getId(),
            questionId,
            analysisId
        );

        FastApiCoverLetterResponseWrapper responseWrapper = webClient.post()
                .uri(uri)
                .bodyValue(requestDto)
                .retrieve()
                .bodyToMono(FastApiCoverLetterResponseWrapper.class)
                .block();

        if (responseWrapper == null || responseWrapper.data() == null) {
            throw new CustomException("AI 응답이 비어있습니다.", ErrorCode.EXTERNAL_API_ERROR);
        }

        FastApiCoverLetterFirstResponseDto aiResult = responseWrapper.data();

        // 7. Persistence (Save Version)
        long nextVersion = postingQuestionVersionRepository.countByCoverLetterQuestion_Id(clQuestion.getId()) + 1;

        PostingQuestionVersion newVersion = PostingQuestionVersion.builder()
                .coverLetterQuestion(clQuestion)
                .gitRepo(githubRepo.getId()) // Save Repo ID
                .versionName(nextVersion)
                .questionContent(aiResult.content())
                .appealPoints(aiResult.keywords() != null ? aiResult.keywords() : List.of())
                .currentChars((long) (aiResult.charCount() != null ? aiResult.charCount() : 0))
                .build();

        PostingQuestionVersion savedVersion = postingQuestionVersionRepository.save(newVersion);
        
        // 8. Map to Response DTO
        return CoverLetterAiResponseDto.from(clQuestion, savedVersion, githubRepo.getRepoFullName());
    }

    @Override
    public CoverLetterAiResponseDto generateCoverLetterReviseByAi(Long userId, Long coverLetterId,
        Long questionId, CoverLetterAiGenerateRequestDto aiGenerate) {

        // 1. User Validation
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("user ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.USER_NOT_FOUND));

        // 2. GitHub Check
        socialAccountRepository.findByUserId(userId)
                .orElseThrow(() -> new CustomException("연동된 깃허브 계정이 없습니다.", ErrorCode.IS_NOT_GITHUB_USER));

        UserCredit userCredit = userCreditRepository.findByUserId(userId)
                .orElseThrow(() -> new CustomException("사용자의 크레딧을 찾을 수 없습니다.", ErrorCode.NOT_FOUND));

        // 더티 체킹
        userCredit.useCredit(1000L); // 자소서 내용 수정 1000 크레딧 소모


        // 3. Question & CoverLetter Validation
        CoverLetterQuestion clQuestion = coverLetterQuestionRepository.findById(questionId)
                .orElseThrow(() -> new CustomException("해당 자소서 문항이 존재하지 않습니다.", ErrorCode.QUESTION_NOT_FOUND));

        CoverLetter coverLetter = clQuestion.getCoverLetter();

        if (!coverLetter.getUser().getId().equals(userId)) {
            throw new CustomException("해당 자소서에 접근할 권한이 없습니다.", ErrorCode.COVER_LETTER_FORBIDDEN);
        }

        if (!coverLetter.getId().equals(coverLetterId)) {
            throw new CustomException("문항이 요청된 자소서에 속하지 않습니다.", ErrorCode.INVALID_PARAMETER);
        }

        // 4. JobPosting & PostingQuestion Logic
        JobPosting jobPosting = coverLetter.getJobPosting();
        PostingQuestion postingQuestion = postingQuestionRepository.findByJobPosting_IdAndQuestionText(jobPosting.getId(), clQuestion.getQuestionText())
                .orElseThrow(() -> new CustomException("원본 공고 문항을 찾을 수 없습니다.", ErrorCode.QUESTION_NOT_FOUND));

        // 5. Fetch Repo Info using SingleAnalysisId
        Long analysisId = aiGenerate.getSingleAnalysisId();
        ssafy.project.baekgu.ai.entity.GithubRepository githubRepo = githubRepositoryRepo.findBySingleAnalysis_Id(analysisId)
            .orElseThrow(() -> new CustomException("해당 분석 결과와 연결된 깃허브 레포지토리를 찾을 수 없습니다.", ErrorCode.INVALID_PARAMETER));

        // 6. Request Body Logic
        if (aiGenerate.getContent() == null || aiGenerate.getUserPrompt() == null) {
             throw new CustomException("첨삭 요청 시 내용과 프롬프트는 필수입니다.", ErrorCode.INVALID_PARAMETER);
        }

        // DTO 분리에 따른 Revise 전용 DTO 사용
        String uri = "/fastapi/v1/coverletter/revise";
        FastApiCoverLetterReviseRequestDto requestDto = new FastApiCoverLetterReviseRequestDto(
            userId,
            jobPosting.getId(),
            questionId,
            analysisId,
            aiGenerate.getContent(), // current_content
            aiGenerate.getUserPrompt() // user_feedback에 매핑
        );
        
        // 7. External Python AI Call
        FastApiCoverLetterReviseResponseWrapper responseWrapper = webClient.post()
                .uri(uri)
                .bodyValue(requestDto)
                .retrieve()
                .bodyToMono(FastApiCoverLetterReviseResponseWrapper.class)
                .block();

        if (responseWrapper == null || responseWrapper.data() == null) {
            throw new CustomException("AI 응답이 비어있습니다.", ErrorCode.EXTERNAL_API_ERROR);
        }

        FastApiCoverLetterReviseResponseDto aiResult = responseWrapper.data();

        // 8. Persistence (Save Version)
        long nextVersion = postingQuestionVersionRepository.countByCoverLetterQuestion_Id(clQuestion.getId()) + 1;

        PostingQuestionVersion newVersion = PostingQuestionVersion.builder()
                .coverLetterQuestion(clQuestion)
                .gitRepo(githubRepo.getId())
                .versionName(nextVersion)
                .questionContent(aiResult.content())
                .appealPoints(List.of()) // Revise API 응답에는 appealPoint가 없으므로 빈 리스트 (또는 기존 값 유지? User Spec에는 없음)
                .currentChars((long) (aiResult.charCount() != null ? aiResult.charCount() : 0))
                .build();

        PostingQuestionVersion savedVersion = postingQuestionVersionRepository.save(newVersion);

        // 9. Map to Response DTO
        return CoverLetterAiResponseDto.from(clQuestion, savedVersion, githubRepo.getRepoFullName());
    }

    private String getRepoName(Long repoId) {
        if (repoId == null) {
            return "Unknown Repo";
        }
        return githubRepositoryRepo.findById(repoId)
            .map(repo -> repo.getRepoFullName())
            .orElse("Unknown Repo");
    }

    public CoverLetterResponseDto getCoverLetterQuestions(Long userId, Long coverLetterId) {

        CoverLetter coverLetter = coverLetterRepository.findByIdAndUser_Id(coverLetterId, userId)
            .orElseThrow(() -> new CustomException("해당 자소서가 존재하지 않거나, 조회 권한이 없습니다.", ErrorCode.COVER_LETTER_FORBIDDEN));

        List<Long> questionIds = coverLetterQuestionRepository.findAllIdsByCoverLetterId(coverLetterId);

        return CoverLetterResponseDto.from(coverLetter, questionIds);
    }

    @Override
    public QuestionDetailResponseDto getQuestionDetail(Long userId, Long coverLetterId,
        Long questionId) {

        CoverLetterQuestion question = coverLetterQuestionRepository.findQuestionDetail(userId, coverLetterId, questionId)
            .orElseThrow(() -> new CustomException("해당 질문을 찾을 수 없거나 권한이 없습니다.", ErrorCode.QUESTION_NOT_FOUND));

        return new QuestionDetailResponseDto(
            question.getId(),
            question.getQuestionNumber(),
            question.getQuestionText(),
            question.getMaxChars()
        );
    }

    @Override
    public AnswerVersionListResponseDto getAnswerVersions(Long userId, Long coverLetterId, Long questionId) {

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new CustomException("user ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.USER_NOT_FOUND));

        CoverLetter coverLetter = coverLetterRepository.findByIdAndUser_Id(coverLetterId, userId)
            .orElseThrow(() -> new CustomException("해당 자소서가 존재하지 않거나, 조회 권한이 없습니다.", ErrorCode.COVER_LETTER_FORBIDDEN));

        // 해당 자소서에 속한 질문인지 확인 (Fetch Join or Optimized Query needed for optimization, but strict requirements asked for just this change)
        coverLetterQuestionRepository.findByIdAndCoverLetter_Id(questionId, coverLetterId)
            .orElseThrow(() -> new CustomException("해당 질문이 존재하지 않거나, 해당 자소서에 속하지 않습니다.", ErrorCode.QUESTION_NOT_FOUND));

        List<PostingQuestionVersion> versions = postingQuestionVersionRepository.findAllByCoverLetterQuestion_IdOrderByVersionNameAsc(questionId);

        List<AnswerVersionResponseDto> versionDtos = versions.stream()
            .map(AnswerVersionResponseDto::from)
            .toList();

        return AnswerVersionListResponseDto.from(versionDtos);
    }

    @Override
    public AnswerVersionDetailResponseDto getAnswerVersionDetail(Long userId, Long coverLetterId,
        Long questionId, Long versionId) {

        return postingQuestionVersionRepository.findAnswerVersionDetail(userId, coverLetterId, questionId, versionId)
            .orElseThrow(() -> new CustomException("해당 버전을 찾을 수 없습니다.", ErrorCode.VERSION_NOT_FOUND));
    }

    @Override
    public AnswerContentResponseDto updateAnswerContent(Long userId, Long coverLetterId,
        Long questionId, Long versionId, AnswerContentUpdateRequestDto contentUpdateRequest) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("사용자를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

        PostingQuestionVersion version = postingQuestionVersionRepository.findById(versionId)
            .orElseThrow(() -> new CustomException("해당 버전을 찾을 수 없습니다.", ErrorCode.VERSION_NOT_FOUND));

        if (!version.getCoverLetterQuestion().getId().equals(questionId)) {
            blackListService.reportInvalidAccess(user);
            throw new CustomException("해당 질문에 속하지 않는 버전입니다.", ErrorCode.VERSION_MISMATCH);
        }

        if (!version.getCoverLetterQuestion().getCoverLetter().getId().equals(coverLetterId)) {
            blackListService.reportInvalidAccess(user);
            throw new CustomException("해당 자소서에 속하지 않는 질문입니다.", ErrorCode.QUESTION_MISMATCH);
        }

        if (!version.getCoverLetterQuestion().getCoverLetter().getUser().getId().equals(userId)) {
            blackListService.reportInvalidAccess(user);
            throw new CustomException("해당 자소서에 대한 권한이 없습니다.", ErrorCode.COVER_LETTER_FORBIDDEN);
        }

        version.updateContent(contentUpdateRequest.getContent());

        return new AnswerContentResponseDto(
            version.getQuestionContent(),
            version.getCurrentChars(),
            version.getModifiedAt()
        );
    }
}
