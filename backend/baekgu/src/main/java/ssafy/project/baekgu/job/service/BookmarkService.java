package ssafy.project.baekgu.job.service;

import ssafy.project.baekgu.job.dto.request.CreateBookmarkFolderRequestDto;

public interface BookmarkService {

    String createBookmarkFolder(Long userId, CreateBookmarkFolderRequestDto createBookmarkFolderRequestDto);

}
