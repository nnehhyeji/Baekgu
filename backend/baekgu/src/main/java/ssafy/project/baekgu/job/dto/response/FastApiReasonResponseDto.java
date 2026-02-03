package ssafy.project.baekgu.job.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

public record FastApiReasonResponseDto(
    @JsonProperty("reason") String reason
) {}
