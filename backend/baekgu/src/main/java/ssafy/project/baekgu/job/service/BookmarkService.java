package ssafy.project.baekgu.job.service;

import ssafy.project.baekgu.job.dto.request.CreateBookmarkFolderRequestDto;
import ssafy.project.baekgu.job.dto.response.BookmarkFolderListResponseDto;

public interface BookmarkService {

    String createBookmarkFolder(Long userId, CreateBookmarkFolderRequestDto createBookmarkFolderRequestDto);

    BookmarkFolderListResponseDto getBookmarkFolderList(Long userId);
}
