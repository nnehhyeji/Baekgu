package ssafy.project.baekgu.ai.dto.response;

import lombok.Builder;
import ssafy.project.baekgu.common.utils.PageInfo;
import ssafy.project.baekgu.common.utils.SortInfo;

import java.util.List;

@Builder
public record RecommendJobPostingListResponseDto(
        PageInfo pageInfo,
        SortInfo sortInfo,
        Long folderId,
        String folderName,
        List<RecommendJobPostingResponseDto> bookmarks

) {
}
