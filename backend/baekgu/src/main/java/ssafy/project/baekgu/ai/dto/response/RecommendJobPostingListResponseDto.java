package ssafy.project.baekgu.ai.dto.response;

import lombok.Builder;
import org.springframework.data.domain.Page;
import ssafy.project.baekgu.common.utils.PageInfo;
import ssafy.project.baekgu.common.utils.SortInfo;

import java.util.List;

@Builder
public record RecommendJobPostingListResponseDto(
        PageInfo pageInfo,
        SortInfo sortInfo,
        List<RecommendJobPostingResponseDto> jobPostings
) {
    public static RecommendJobPostingListResponseDto of(Page<?> page, List<RecommendJobPostingResponseDto> dtoList) {
        return RecommendJobPostingListResponseDto.builder()
                .jobPostings(dtoList)
                .pageInfo(PageInfo.of(page))
                .sortInfo(SortInfo.of(page))
                .build();
    }
}
