package ssafy.project.baekgu.job.dto.response;

import lombok.Builder;

import java.util.List;

@Builder
public record BookmarkFolderListResponseDto(
        List<BookmarkFolderResponseDto> bookmarkFolders
) {
}
