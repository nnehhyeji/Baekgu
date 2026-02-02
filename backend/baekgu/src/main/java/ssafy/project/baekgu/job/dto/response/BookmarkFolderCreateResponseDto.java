package ssafy.project.baekgu.job.dto.response;

import lombok.Builder;

@Builder
public record BookmarkFolderCreateResponseDto(
        Long bookmarkFolderId,
        String bookmarkFolderName) {
}
