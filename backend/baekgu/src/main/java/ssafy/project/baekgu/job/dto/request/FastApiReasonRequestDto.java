package ssafy.project.baekgu.job.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;

public record FastApiReasonRequestDto(
    @JsonProperty("report_id") Long reportId,
    @JsonProperty("job_posting_id") Long jobPostingId
) {}
