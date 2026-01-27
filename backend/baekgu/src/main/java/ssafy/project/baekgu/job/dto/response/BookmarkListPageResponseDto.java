package ssafy.project.baekgu.job.dto.response;

import lombok.Builder;
import ssafy.project.baekgu.common.utils.PageInfo;
import ssafy.project.baekgu.common.utils.SortInfo;

import java.util.List;

@Builder
public record BookmarkListPageResponseDto(
        PageInfo pageInfo,
        SortInfo sortInfo,
        Long folderId,
        String folderName,
        List<BookmarkDetailResponseDto> bookmarks

) {
}
