package ssafy.project.baekgu.coverLetter.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import ssafy.project.baekgu.auth.security.CustomUserDetails;
import ssafy.project.baekgu.common.advice.SuccessResponse;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterListResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterResponseDto;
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

}
