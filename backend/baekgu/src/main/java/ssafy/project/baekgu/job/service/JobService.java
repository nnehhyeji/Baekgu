package ssafy.project.baekgu.job.service;

import ssafy.project.baekgu.job.dto.condition.JobPostingSearchCond;
import ssafy.project.baekgu.job.dto.response.JobPostingListResponseDto;
import ssafy.project.baekgu.job.dto.response.JobPostingResponseDto;
import ssafy.project.baekgu.job.dto.response.RecommendationReasonResponseDto;

public interface JobService {

    JobPostingResponseDto getJobPostingDetail(Long userId, Long jobPostingId);

    JobPostingListResponseDto searchJobPosting(Long userId, JobPostingSearchCond jobPostingSearchCond);

    RecommendationReasonResponseDto getRecommendationReason(Long userId, Long jobPostingId);

}
