package ssafy.project.baekgu.coverLetter.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record FastApiCoverLetterFirstResponseDto(
    @JsonProperty("content") String content,
    @JsonProperty("char_count") Integer charCount,
    @JsonProperty("keywords") List<String> keywords,
    @JsonProperty("company") String company,
    @JsonProperty("question") String question
) {}
