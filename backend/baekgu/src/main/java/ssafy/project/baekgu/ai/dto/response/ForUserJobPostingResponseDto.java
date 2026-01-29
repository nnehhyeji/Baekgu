package ssafy.project.baekgu.ai.dto.response;

import java.util.List;

public record ForUserJobPostingResponseDto(
        List<Long> jasoseolIds,
        Long reportId
) {
}
