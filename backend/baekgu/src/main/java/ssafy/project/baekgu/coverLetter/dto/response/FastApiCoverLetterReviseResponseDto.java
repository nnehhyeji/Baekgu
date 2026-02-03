package ssafy.project.baekgu.coverLetter.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record FastApiCoverLetterReviseResponseDto(
    @JsonProperty("status") String status,
    @JsonProperty("content") String content,
    @JsonProperty("char_count") Integer charCount
) {}
