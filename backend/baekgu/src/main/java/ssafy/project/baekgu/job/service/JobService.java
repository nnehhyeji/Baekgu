package ssafy.project.baekgu.job.service;

import ssafy.project.baekgu.job.dto.condition.JobPostingSearchCond;
import ssafy.project.baekgu.job.dto.response.JobPostingListResponseDto;
import ssafy.project.baekgu.job.dto.response.JobPostingResponseDto;

public interface JobService {

    JobPostingResponseDto getJobPostingDetail(Long userId, Long jobPostingId);

    JobPostingListResponseDto searchJobPosting(JobPostingSearchCond jobPostingSearchCond);

}
