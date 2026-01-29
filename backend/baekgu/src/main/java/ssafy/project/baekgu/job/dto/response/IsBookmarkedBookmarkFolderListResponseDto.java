package ssafy.project.baekgu.job.dto.response;


import java.util.List;

public record IsBookmarkedBookmarkFolderListResponseDto(
        List<IsBookmarkedBookmarkFolderResponseDto> isBookmarkedBookmarkFolderResponseDtoList
) {
    public static IsBookmarkedBookmarkFolderListResponseDto from(List<IsBookmarkedBookmarkFolderResponseDto> list) {
        return new IsBookmarkedBookmarkFolderListResponseDto(list);
    }
}