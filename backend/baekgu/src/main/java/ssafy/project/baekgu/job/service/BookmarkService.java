package ssafy.project.baekgu.job.service;

import org.springframework.data.domain.Pageable;
import ssafy.project.baekgu.job.dto.request.CreateBookmarkFolderRequestDto;
import ssafy.project.baekgu.job.dto.request.UpdateBookmarkFolderRequestDto;
import ssafy.project.baekgu.job.dto.response.BookmarkFolderListResponseDto;
import ssafy.project.baekgu.job.dto.response.BookmarkListPageResponseDto;
import ssafy.project.baekgu.job.dto.response.IsBookmarkedBookmarkFolderListResponseDto;
import ssafy.project.baekgu.job.dto.response.IsBookmarkedBookmarkFolderResponseDto;

import java.util.List;

public interface BookmarkService {

    String createBookmarkFolder(Long userId, CreateBookmarkFolderRequestDto createBookmarkFolderRequestDto);

    BookmarkFolderListResponseDto getBookmarkFolderList(Long userId);

    String updateBookmarkFolder(Long userId, Long folderId, UpdateBookmarkFolderRequestDto requestDto);

    void deleteBookmarkFolder(Long userId, Long folderId);

    void addJobPostingInBookmarkFolder(Long userId, Long bookmarkFolderId, Long jobPostingId);

    void deleteJobPostingFromBookmarkFolder(Long userId, Long bookmarkFolderId, Long jobPostingId);

    BookmarkListPageResponseDto getJobPostingsInFolder(Long userId, Long folderId, Pageable pageable);

    IsBookmarkedBookmarkFolderListResponseDto getFoldersWithBookmarkStatus(Long userId, Long jobPostingId);

}
