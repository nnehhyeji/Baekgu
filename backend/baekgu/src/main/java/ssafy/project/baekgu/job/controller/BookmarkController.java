package ssafy.project.baekgu.job.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import ssafy.project.baekgu.auth.security.CustomUserDetails;
import ssafy.project.baekgu.common.advice.SuccessResponse;
import ssafy.project.baekgu.job.dto.request.CreateBookmarkFolderRequestDto;
import ssafy.project.baekgu.job.dto.request.UpdateBookmarkFolderRequestDto;
import ssafy.project.baekgu.job.dto.response.BookmarkFolderListResponseDto;
import ssafy.project.baekgu.job.dto.response.BookmarkListPageResponseDto;
import ssafy.project.baekgu.job.dto.response.IsBookmarkedBookmarkFolderListResponseDto;
import ssafy.project.baekgu.job.dto.response.IsBookmarkedBookmarkFolderResponseDto;
import ssafy.project.baekgu.job.service.BookmarkService;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/bookmarks")
public class BookmarkController {

    private final BookmarkService bookmarkService;

    @PostMapping("")
    @ResponseStatus(HttpStatus.CREATED)
    public SuccessResponse createBookmarkFolder(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @RequestBody CreateBookmarkFolderRequestDto createBookmarkFolderRequestDto
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        String bookmarkFolderName = bookmarkService.createBookmarkFolder(userId, createBookmarkFolderRequestDto);
        return SuccessResponse.success("북마크 폴더 생성 성공", bookmarkFolderName);
    }

    @GetMapping("")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse getBookmarkFolderList(
            @AuthenticationPrincipal CustomUserDetails customUserDetails) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        BookmarkFolderListResponseDto bookmarkFolderListResponseDto = bookmarkService.getBookmarkFolderList(userId);
        return SuccessResponse.success("북마크 폴더 리스트 조회 성공", bookmarkFolderListResponseDto);
    }

    @PutMapping("/{bookmarkFolderId}")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse updateBookmarkFolder(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @PathVariable Long bookmarkFolderId,
            @RequestBody UpdateBookmarkFolderRequestDto updateBookmarkFolderRequestDto
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        String updateBookmarkFolderName = bookmarkService.updateBookmarkFolder(userId, bookmarkFolderId, updateBookmarkFolderRequestDto);

        return SuccessResponse.success("북마크 폴더 이름 수정 성공", updateBookmarkFolderName);
    }

    @DeleteMapping("/{bookmarkFolderId}")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse deleteBookmarkFolder(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @PathVariable Long bookmarkFolderId
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        bookmarkService.deleteBookmarkFolder(userId, bookmarkFolderId);

        return SuccessResponse.success("북마크 폴더 삭제 성공", null);
    }

    @PostMapping("/{bookmarkFolderId}/job-postings/{jobPostingId}")
    @ResponseStatus(HttpStatus.CREATED)
    public SuccessResponse addJobPostingInBookmarkFolder(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @PathVariable Long bookmarkFolderId,
            @PathVariable Long jobPostingId
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        bookmarkService.addJobPostingInBookmarkFolder(userId, bookmarkFolderId, jobPostingId);
        return SuccessResponse.success("해당 공고를 북마크에 추가했습니다.", null);
    }

    @DeleteMapping("/{bookmarkFolderId}/job-postings/{jobPostingId}")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse deleteJobPostingFromBookmarkFolder(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @PathVariable Long bookmarkFolderId,
            @PathVariable Long jobPostingId
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        bookmarkService.deleteJobPostingFromBookmarkFolder(userId, bookmarkFolderId, jobPostingId);
        return SuccessResponse.success("해당 공고를 북마크에서 삭제했습니다.", null);
    }

    @GetMapping("/{bookmarkFolderId}")
    @ResponseStatus(HttpStatus.OK) // 해당 공고 필터링이 필요한가요?
    public SuccessResponse getJobPostingsInFolder(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @PathVariable Long bookmarkFolderId,
            @PageableDefault(size = 10, direction = Sort.Direction.DESC) Pageable pageable
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        BookmarkListPageResponseDto response = bookmarkService.getJobPostingsInFolder(userId, bookmarkFolderId, pageable);
        return SuccessResponse.success("북마크 목록 조회 성공", response);
    }

    @GetMapping("/job-postings/{jobPostingId}")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse getIsBookmarkJobPostingBookmarkFolder(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @PathVariable Long jobPostingId
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        IsBookmarkedBookmarkFolderListResponseDto isBookmarkedBookmarkFolderResponseDto = bookmarkService.getFoldersWithBookmarkStatus(userId, jobPostingId);
        return SuccessResponse.success("북마크가 된 폴더 리스트 출력 성공", isBookmarkedBookmarkFolderResponseDto);
    }

}
