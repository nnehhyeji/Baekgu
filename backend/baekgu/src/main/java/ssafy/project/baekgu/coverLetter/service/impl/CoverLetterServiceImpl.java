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
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.coverLetter.dto.request.CoverLetterAiGenerateRequestDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterListResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterNameUpdateResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterStatusUpdateResponseDto;
import ssafy.project.baekgu.ai.repository.GithubRepositoryRepo;

import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterAiResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.PythonAiResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.PythonResponseWrapper;
import ssafy.project.baekgu.coverLetter.dto.response.QuestionResponseDto;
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
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.repository.SocialAccountRepository;
import ssafy.project.baekgu.user.repository.UserRepository;
import org.springframework.web.reactive.function.client.WebClient;
import ssafy.project.baekgu.coverLetter.entity.PostingQuestionVersion;
import ssafy.project.baekgu.coverLetter.repository.PostingQuestionVersionRepository;

import java.util.HashMap;
import java.util.Map;

@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class CoverLetterServiceImpl implements CoverLetterService {

    private final UserRepository userRepository;
    private final CoverLetterRepository coverLetterRepository;
    private final CoverLetterQuestionRepository coverLetterQuestionRepository;
    private final SocialAccountRepository socialAccountRepository;
    private final JobPostingRepository jobPostingRepository;
    private final PostingQuestionRepository postingQuestionRepository;
    private final PostingQuestionVersionRepository postingQuestionVersionRepository;
    private final GithubRepositoryRepo githubRepositoryRepo;
    private final WebClient webClient;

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
    public CoverLetterAiResponseDto generateCoverLetterAnswerByAi(Long userId, Long coverLetterId,
                                                                   Long questionId, CoverLetterAiGenerateRequestDto aiGenerate) {
        // 1. User Validation
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("user ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.USER_NOT_FOUND));

        // 2. GitHub Check
        socialAccountRepository.findByUserId(userId)
                .orElseThrow(() -> new CustomException("연동된 깃허브 계정이 없습니다.", ErrorCode.IS_NOT_GITHUB_USER));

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

        // 5. External Python AI Call
        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("user_id", userId);
        requestBody.put("posting_id", jobPosting.getId());
        requestBody.put("question_id", postingQuestion.getId());
        requestBody.put("git_repo_id", aiGenerate.getGitRepoId());
        requestBody.put("content", aiGenerate.getContent());
        requestBody.put("user_prompt", aiGenerate.getUserPrompt());

        PythonResponseWrapper responseWrapper = webClient.post()
                .uri("http://localhost:8000/fastapi/v1/coverletter/first")
                .bodyValue(requestBody)
                .retrieve()
                .bodyToMono(PythonResponseWrapper.class)
                .block();

        if (responseWrapper == null || responseWrapper.data() == null) {
            throw new CustomException("AI 응답이 비어있습니다.", ErrorCode.EXTERNAL_API_ERROR);
        }

        PythonAiResponseDto aiResult = responseWrapper.data();

        // 6. Persistence (Save Version)
        long nextVersion = postingQuestionVersionRepository.countByCoverLetterQuestion_Id(clQuestion.getId()) + 1;

        PostingQuestionVersion newVersion = PostingQuestionVersion.builder()
                .coverLetterQuestion(clQuestion)
                .gitRepo(aiGenerate.getGitRepoId())
                .versionName(nextVersion)
                .questionContent(aiResult.content())
                .appealPoints(aiResult.keywords())
                .currentChars((long) aiResult.charCount())
                .build();

        PostingQuestionVersion savedVersion = postingQuestionVersionRepository.save(newVersion);
        
        // 7. Map to Response DTO
        return CoverLetterAiResponseDto.from(clQuestion, savedVersion, getRepoName(
            aiGenerate.getGitRepoId()));
    }

    private String getRepoName(Long repoId) {
        if (repoId == null) {
            return "Unknown Repo";
        }
        return githubRepositoryRepo.findById(repoId)
                .map(repo -> repo.getRepoFullName())
                .orElse("Unknown Repo");
    }
}
