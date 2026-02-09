package ssafy.project.baekgu.job.repository.query;

import java.util.List;
import ssafy.project.baekgu.job.dto.condition.JobPostingSearchCond;
import ssafy.project.baekgu.job.dto.response.JobPostingResponseDto;

public interface JobPostingQueryRepository {
    List<JobPostingResponseDto> searchJobPosting(Long userId, JobPostingSearchCond cond);
}
