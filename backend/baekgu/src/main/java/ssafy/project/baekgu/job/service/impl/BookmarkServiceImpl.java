package ssafy.project.baekgu.job.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.job.dto.request.CreateBookmarkFolderRequestDto;
import ssafy.project.baekgu.job.dto.response.BookmarkFolderListResponseDto;
import ssafy.project.baekgu.job.dto.response.BookmarkFolderResponseDto;
import ssafy.project.baekgu.job.entity.JobBookmarkFolder;
import ssafy.project.baekgu.job.repository.JobBookmarkFolderRepository;
import ssafy.project.baekgu.job.service.BookmarkService;
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.repository.UserRepository;

import java.util.List;

@Service
@Transactional
@RequiredArgsConstructor
public class BookmarkServiceImpl implements BookmarkService {

    private final UserRepository userRepository;
    private final JobBookmarkFolderRepository jobBookmarkFolderRepository;

    @Override
    public String createBookmarkFolder(Long userId, CreateBookmarkFolderRequestDto createBookmarkFolderRequestDto) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("해당 유저를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

        if (jobBookmarkFolderRepository.existsByFolderName(createBookmarkFolderRequestDto.getFolderName())) {
            throw new CustomException("이미 북마크 폴더 이름이 존재합니다.", ErrorCode.ALREADY_BOOKMARKED);
        }

        JobBookmarkFolder jobBookmarkFolder = JobBookmarkFolder.builder()
                .user(user)
                .folderName(createBookmarkFolderRequestDto.getFolderName())
                .build();

        jobBookmarkFolderRepository.save(jobBookmarkFolder);

        return createBookmarkFolderRequestDto.getFolderName();
    }

    @Override
    @Transactional(readOnly = true)
    public BookmarkFolderListResponseDto getBookmarkFolderList(Long userId) {

        userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("해당 유저를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

        List<BookmarkFolderResponseDto> folderList = jobBookmarkFolderRepository.findFolderListWithCountByUserId(userId);

        return BookmarkFolderListResponseDto.builder()
                .bookmarkFolders(folderList)
                .build();
    }

}
