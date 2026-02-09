package ssafy.project.baekgu.job.dto.response;

import ssafy.project.baekgu.job.entity.JobBookmarkFolder;

public record IsBookmarkedBookmarkFolderResponseDto(
        Long folderId,
        String folderName,
        boolean isBookmarked
) {
    public static IsBookmarkedBookmarkFolderResponseDto of(JobBookmarkFolder folder, boolean isBookmarked) {
        return new IsBookmarkedBookmarkFolderResponseDto(
                folder.getId(),
                folder.getFolderName(),
                isBookmarked
        );
    }
}