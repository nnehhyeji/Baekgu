package ssafy.project.baekgu.job.dto.response;

import lombok.Builder;

@Builder
public record BookmarkFolderResponseDto(
        Long bookmarkFolderId,
        String folderName,
        Long bookmarkCount
) {
}
