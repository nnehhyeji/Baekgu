package ssafy.project.baekgu.job.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record RecommendationReasonResponseDto(Long score, String recommendation) {

}
