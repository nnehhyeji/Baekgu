package ssafy.project.baekgu.job.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import ssafy.project.baekgu.auth.security.CustomUserDetails;
import ssafy.project.baekgu.common.advice.SuccessResponse;
import ssafy.project.baekgu.job.dto.request.CreateBookmarkFolderRequestDto;
import ssafy.project.baekgu.job.dto.response.BookmarkFolderListResponseDto;
import ssafy.project.baekgu.job.service.BookmarkService;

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

}
