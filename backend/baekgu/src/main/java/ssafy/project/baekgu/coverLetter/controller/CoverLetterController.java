package ssafy.project.baekgu.coverLetter.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import ssafy.project.baekgu.auth.security.CustomUserDetails;
import ssafy.project.baekgu.common.advice.SuccessResponse;
import ssafy.project.baekgu.coverLetter.dto.request.AnswerContentUpdateRequestDto;
import ssafy.project.baekgu.coverLetter.dto.request.CoverLetterAiGenerateRequestDto;
import ssafy.project.baekgu.coverLetter.dto.request.CoverLetterNameUpdateRequestDto;
import ssafy.project.baekgu.coverLetter.dto.request.CoverLetterStatusUpdateRequestDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterAiResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.AnswerContentResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.AnswerVersionDetailResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.AnswerVersionListResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterListResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterNameUpdateResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterStatusUpdateResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.QuestionDetailResponseDto;
import ssafy.project.baekgu.coverLetter.service.CoverLetterService;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/cover-letters")
public class CoverLetterController {

    private final CoverLetterService coverLetterService;

    @ResponseStatus(HttpStatus.OK)
    @GetMapping()
    public SuccessResponse getMyCoverLetters(
        @AuthenticationPrincipal CustomUserDetails customUserDetails,
        @RequestParam(name = "sortBy", defaultValue = "endDateAt") String sortBy,
        @RequestParam(name = "sortDirection", defaultValue = "asc") String sortDirection,
        @RequestParam(name = "size", defaultValue = "10") int size,
        @RequestParam(name = "page", defaultValue = "0") int page,
        @RequestParam(name = "status", required = false) String status
    ) {

        Pageable pageable = PageRequest.of(
            page,
            size,
            Sort.by(Sort.Direction.fromString(sortDirection), sortBy));

        CoverLetterListResponseDto coverLetterListResponseDto = coverLetterService.getMyCoverLetters(customUserDetails.getUserId(), status, pageable);

        return new SuccessResponse("작성 중인 자소서 목록 조회를 성공했습니다.", coverLetterListResponseDto);
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/{jobPostingId}")
    public SuccessResponse createCoverLetter(
        @AuthenticationPrincipal CustomUserDetails customUserDetails,
        @PathVariable("jobPostingId") Long jobPostingId
    ) {

        CoverLetterResponseDto coverLetter = coverLetterService.createCoverLetter(customUserDetails.getUserId(), jobPostingId);

        return new SuccessResponse("내 자소서로 추가를 성공했습니다.", coverLetter);
    }

    @ResponseStatus(HttpStatus.OK)
    @PutMapping("/{coverLetterId}/name")
    public SuccessResponse updateCoverLetterName(
        @AuthenticationPrincipal CustomUserDetails customUserDetails,
        @PathVariable("coverLetterId") Long coverLetterId,
        @Valid @RequestBody CoverLetterNameUpdateRequestDto updateName
    ) {

        CoverLetterNameUpdateResponseDto newName = coverLetterService.updateCoverLetterName(customUserDetails.getUserId(), coverLetterId, updateName.getName());

        return new SuccessResponse("자소서 이름 수정을 성공했습니다.", newName);
    }

    @ResponseStatus(HttpStatus.OK)
    @PutMapping("/{coverLetterId}/status")
    public SuccessResponse updateCoverLetterStatus(
        @AuthenticationPrincipal CustomUserDetails customUserDetails,
        @PathVariable("coverLetterId") Long coverLetterId,
        @Valid @RequestBody CoverLetterStatusUpdateRequestDto updateStatus
    ) {
        CoverLetterStatusUpdateResponseDto newStatus = coverLetterService.updateCoverLetterStatus(customUserDetails.getUserId(), coverLetterId, updateStatus.getStatus());

        return new SuccessResponse("자소서 상태 수정을 성공했습니다.", newStatus);
    }

    @ResponseStatus(HttpStatus.OK)
    @DeleteMapping("/{coverLetterId}")
    public SuccessResponse deleteCoverLetter(
        @AuthenticationPrincipal CustomUserDetails customUserDetails,
        @PathVariable("coverLetterId") Long coverLetterId
    ) {

        coverLetterService.deleteCoverLetter(customUserDetails.getUserId(), coverLetterId);

        return new SuccessResponse("자소서 삭제를 성공했습니다.", null);
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/{coverLetterId}/questions/{questionId}/first")
    public SuccessResponse generateCoverLetterFirstByAi(
        @AuthenticationPrincipal CustomUserDetails customUserDetails,
        @PathVariable("coverLetterId") Long coverLetterId,
        @PathVariable("questionId") Long questionId,
        @Valid @RequestBody CoverLetterAiGenerateRequestDto aiRequestDto
    ) {

        CoverLetterAiResponseDto coverLetterAiResponseDto = coverLetterService.generateCoverLetterFirstByAi(
            customUserDetails.getUserId(), coverLetterId, questionId, aiRequestDto);

        return new SuccessResponse("자소서 문항 내용 AI 초안 생성을 성공했습니다.", coverLetterAiResponseDto);
    }

    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping("/{coverLetterId}/questions/{questionId}/revise")
    public SuccessResponse generateCoverLetterReviseByAi(
        @AuthenticationPrincipal CustomUserDetails customUserDetails,
        @PathVariable("coverLetterId") Long coverLetterId,
        @PathVariable("questionId") Long questionId,
        @Valid @RequestBody CoverLetterAiGenerateRequestDto aiRequestDto
    ) {

        CoverLetterAiResponseDto coverLetterAiResponseDto = coverLetterService.generateCoverLetterReviseByAi(
            customUserDetails.getUserId(), coverLetterId, questionId, aiRequestDto);

        return new SuccessResponse("자소서 문항 내용 AI 수정을 성공했습니다.", coverLetterAiResponseDto);
    }

    @ResponseStatus(HttpStatus.OK)
    @GetMapping("/{coverLetterId}/questions")
    public SuccessResponse getCoverLetterQuestions(
        @AuthenticationPrincipal CustomUserDetails customUserDetails,
        @PathVariable("coverLetterId") Long coverLetterId
    ) {

        CoverLetterResponseDto coverLetterResponseDto = coverLetterService.getCoverLetterQuestions(customUserDetails.getUserId(), coverLetterId);

        return new SuccessResponse("자소서 문항 조회를 성공했습니다.", coverLetterResponseDto);
    }

    @ResponseStatus(HttpStatus.OK)
    @GetMapping("/{coverLetterId}/questions/{questionId}")
    public SuccessResponse getQuestionDetail(
        @AuthenticationPrincipal CustomUserDetails customUserDetails,
        @PathVariable("coverLetterId") Long coverLetterId,
        @PathVariable("questionId") Long questionId
    ) {

        QuestionDetailResponseDto questionDetail = coverLetterService
            .getQuestionDetail(customUserDetails.getUserId(), coverLetterId, questionId);

        return new SuccessResponse("자소서 문항 조회를 성공했습니다.", questionDetail);
    }

    @ResponseStatus(HttpStatus.OK)
    @GetMapping("/{coverLetterId}/questions/{questionId}/answers")
    public SuccessResponse getAnswerVersions (
        @AuthenticationPrincipal CustomUserDetails customUserDetails,
        @PathVariable("coverLetterId") Long coverLetterId,
        @PathVariable("questionId") Long questionId
    ) {

        AnswerVersionListResponseDto answerVersions = coverLetterService
            .getAnswerVersions(customUserDetails.getUserId(), coverLetterId, questionId);

        return new SuccessResponse("자소서 버전 조회를 성공했습니다.", answerVersions);
    }

    @ResponseStatus(HttpStatus.OK)
    @GetMapping("/{coverLetterId}/questions/{questionId}/answers/{versionId}")
    public SuccessResponse getAnswerVersionDetail(
        @AuthenticationPrincipal CustomUserDetails customUserDetails,
        @PathVariable("coverLetterId") Long coverLetterId,
        @PathVariable("questionId") Long questionId,
        @PathVariable("versionId") Long versionId
    ) {

        AnswerVersionDetailResponseDto answerVersionDetail = coverLetterService
            .getAnswerVersionDetail(customUserDetails.getUserId(), coverLetterId, questionId, versionId);

        return new SuccessResponse("자소서 문항 내용 조회를 성공했습니다.", answerVersionDetail);
    }

    @ResponseStatus(HttpStatus.OK)
    @PutMapping("/{coverLetterId}/questions/{questionId}/answer/{versionId}")
    public SuccessResponse updateAnswerContent(
        @AuthenticationPrincipal CustomUserDetails customUserDetails,
        @PathVariable("coverLetterId") Long coverLetterId,
        @PathVariable("questionId") Long questionId,
        @PathVariable("versionId") Long versionId,
        @Valid @RequestBody AnswerContentUpdateRequestDto contentUpdateRequest
    ) {

        AnswerContentResponseDto answerContentResponseDto = coverLetterService
            .updateAnswerContent(customUserDetails.getUserId(), coverLetterId, questionId, versionId, contentUpdateRequest);

        return new SuccessResponse("자소서 문항 내용 유저 수정을 성공했습니다.", answerContentResponseDto);
    }

}
