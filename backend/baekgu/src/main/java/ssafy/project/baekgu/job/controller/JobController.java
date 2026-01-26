package ssafy.project.baekgu.job.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import ssafy.project.baekgu.common.advice.SuccessResponse;
import ssafy.project.baekgu.job.dto.response.JobPostingResponseDto;
import ssafy.project.baekgu.job.service.JobService;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/job-postings")
public class JobController {

    private final JobService jobService;

    @ResponseStatus(HttpStatus.OK)
    @GetMapping("/{jobPostingId}")
    public SuccessResponse getJobPostingDetail(
//        @AuthenticationPrincipal
            @PathVariable("jobPostingId") Long jobPostingId
        ) {

        Long userId = 1L;
        JobPostingResponseDto jobPostingResponseDto = jobService.getJobPostingDetail(userId, jobPostingId);

        return new SuccessResponse("공고 상세 정보 조회를 성공했습니다.", jobPostingResponseDto);
    }

}
