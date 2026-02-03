package ssafy.project.baekgu.coverLetter.dto.request;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record FastApiCoverLetterReviseRequestDto(
    @JsonProperty("user_id") Long userId,
    @JsonProperty("posting_id") Long postingId,
    @JsonProperty("question_id") Long questionId,
    @JsonProperty("analysis_id") Long analysisId,
    @JsonProperty("current_content") String currentContent,
    @JsonProperty("user_feedback") String userFeedback
) {}
