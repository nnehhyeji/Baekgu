package ssafy.project.baekgu.job.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.common.utils.PageInfo;
import ssafy.project.baekgu.common.utils.SortInfo;
import ssafy.project.baekgu.job.dto.request.CreateBookmarkFolderRequestDto;
import ssafy.project.baekgu.job.dto.request.UpdateBookmarkFolderRequestDto;
import ssafy.project.baekgu.job.dto.response.*;
import ssafy.project.baekgu.job.entity.JobBookmark;
import ssafy.project.baekgu.job.entity.JobBookmarkFolder;
import ssafy.project.baekgu.job.entity.JobPosting;
import ssafy.project.baekgu.job.repository.JobBookmarkFolderRepository;
import ssafy.project.baekgu.job.repository.JobBookmarkRepository;
import ssafy.project.baekgu.job.repository.JobPostingRepository;
import ssafy.project.baekgu.job.service.BookmarkService;
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.repository.UserRepository;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@Transactional
@RequiredArgsConstructor
public class BookmarkServiceImpl implements BookmarkService {

        private final UserRepository userRepository;
        private final JobBookmarkFolderRepository jobBookmarkFolderRepository;
        private final JobPostingRepository jobPostingRepository;
        private final JobBookmarkRepository jobBookmarkRepository;

        @Override
        public BookmarkFolderCreateResponseDto createBookmarkFolder(Long userId,
                        CreateBookmarkFolderRequestDto createBookmarkFolderRequestDto) {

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

                return BookmarkFolderCreateResponseDto.builder()
                                .bookmarkFolderId(jobBookmarkFolder.getId())
                                .bookmarkFolderName(jobBookmarkFolder.getFolderName())
                                .build();
        }

        @Override
        @Transactional(readOnly = true)
        public BookmarkFolderListResponseDto getBookmarkFolderList(Long userId) {

                userRepository.findById(userId)
                                .orElseThrow(() -> new CustomException("해당 유저를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

                List<BookmarkFolderResponseDto> folderList = jobBookmarkFolderRepository
                                .findFolderListWithCountByUserId(userId);

                return BookmarkFolderListResponseDto.builder()
                                .bookmarkFolders(folderList)
                                .build();
        }

        @Override
        public String updateBookmarkFolder(Long userId, Long folderId, UpdateBookmarkFolderRequestDto requestDto) {

                JobBookmarkFolder folder = jobBookmarkFolderRepository.findById(folderId)
                                .orElseThrow(() -> new CustomException("해당 폴더를 찾을 수 없습니다.", ErrorCode.NOT_FOUND));

                if (!folder.getUser().getId().equals(userId)) {
                        throw new CustomException("수정 권한이 없습니다.", ErrorCode.ACCESS_DENIED);
                }

                if (jobBookmarkFolderRepository.existsByFolderName(requestDto.getFolderName())) {
                        throw new CustomException("이미 존재하는 폴더 이름입니다.", ErrorCode.ALREADY_BOOKMARKED);
                }

                folder.updateFolderName(requestDto.getFolderName());
                return requestDto.getFolderName();
        }

        @Override
        public void deleteBookmarkFolder(Long userId, Long bookmarkFolderId) {

                JobBookmarkFolder bookmarkFolder = jobBookmarkFolderRepository.findById(bookmarkFolderId)
                                .orElseThrow(() -> new CustomException("해당 폴더를 찾을 수 없습니다.", ErrorCode.NOT_FOUND));

                if (!bookmarkFolder.getUser().getId().equals(userId)) {
                        throw new CustomException("삭제 권한이 없습니다.", ErrorCode.ACCESS_DENIED);
                }
                // DB에서 'delete from job_bookmarks where folder_id = ?' 쿼리가 한 번 실행됩니다.
                // 아래 코드가 자식 데이터 북마크 벌크 삭제
                jobBookmarkRepository.deleteByJobBookmarkFolderId(bookmarkFolderId);
                // 그다음 부모 폴더 삭제
                jobBookmarkFolderRepository.delete(bookmarkFolder);
        }

        @Override
        public void addJobPostingInBookmarkFolder(Long userId, Long bookmarkFolderId, Long jobPostingId) {

                userRepository.findById(userId)
                                .orElseThrow(() -> new CustomException("해당 유저를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

                JobBookmarkFolder folder = jobBookmarkFolderRepository.findById(bookmarkFolderId)
                                .orElseThrow(() -> new CustomException("해당 폴더를 찾을 수 없습니다.", ErrorCode.NOT_FOUND));

                JobPosting jobPosting = jobPostingRepository.findById(jobPostingId)
                                .orElseThrow(() -> new CustomException("해당 공고를 찾을 수 없습니다.",
                                                ErrorCode.JOB_POSTING_NOT_FOUND));

                if (!folder.getUser().getId().equals(userId)) {
                        throw new CustomException("권한이 없는 폴더입니다.", ErrorCode.ACCESS_DENIED);
                }

                if (jobBookmarkRepository.existsByJobBookmarkFolderIdAndJobPostingId(bookmarkFolderId, jobPostingId)) {
                        throw new CustomException("이미 이 폴더에 북마크된 공고입니다.", ErrorCode.ALREADY_BOOKMARKED);
                }

                JobBookmark jobBookmark = JobBookmark.builder()
                                .jobPosting(jobPosting)
                                .jobBookmarkFolder(folder)
                                .build();

                jobBookmarkRepository.save(jobBookmark);

        }

        @Override
        @Transactional
        public void deleteJobPostingFromBookmarkFolder(Long userId, Long bookmarkFolderId, Long jobPostingId) {

                userRepository.findById(userId)
                                .orElseThrow(() -> new CustomException("해당 유저를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

                JobBookmarkFolder folder = jobBookmarkFolderRepository.findById(bookmarkFolderId)
                                .orElseThrow(() -> new CustomException("해당 폴더를 찾을 수 없습니다.", ErrorCode.NOT_FOUND));

                if (!folder.getUser().getId().equals(userId)) {
                        throw new CustomException("권한이 없는 폴더입니다.", ErrorCode.ACCESS_DENIED);
                }

                if (!jobBookmarkRepository.existsByJobBookmarkFolderIdAndJobPostingId(bookmarkFolderId, jobPostingId)) {
                        throw new CustomException("해당 폴더에 북마크된 공고가 없습니다.", ErrorCode.NOT_FOUND);
                }

                jobBookmarkRepository.deleteByJobBookmarkFolderIdAndJobPostingId(bookmarkFolderId, jobPostingId);
        }

        @Override
        @Transactional(readOnly = true)
        public BookmarkListPageResponseDto getJobPostingsInFolder(Long userId, Long folderId, Pageable pageable) {
                JobBookmarkFolder folder = jobBookmarkFolderRepository.findById(folderId)
                                .orElseThrow(() -> new CustomException("해당 폴더를 찾을 수 없습니다.", ErrorCode.NOT_FOUND));

                if (!folder.getUser().getId().equals(userId)) {
                        throw new CustomException("조회 권한이 없습니다.", ErrorCode.ACCESS_DENIED);
                }

                Page<JobBookmark> bookmarkPage = jobBookmarkRepository.findAllByJobBookmarkFolderId(folderId, pageable);

                List<BookmarkDetailResponseDto> bookmarkDetails = bookmarkPage.getContent().stream()
                                .map(b -> BookmarkDetailResponseDto.builder()
                                                .jobPostingId(b.getId())
                                                .companyName(b.getJobPosting().getCompanyName())
                                                .companyImage(b.getJobPosting().getCompanyImage())
                                                .recruitTitle(b.getJobPosting().getRecruitTitle())
                                                .jobTitle(b.getJobPosting().getJobRole())
                                                .careerType(b.getJobPosting().getCareerType())
                                                .companyType(b.getJobPosting().getCompanyType())
                                                .employmentType(b.getJobPosting().getEmploymentType())
                                                .employmentStartDate(b.getJobPosting().getEmploymentStartDate())
                                                .employmentEndDate(b.getJobPosting().getEmploymentEndDate())
                                                .build())
                                .toList();

                return BookmarkListPageResponseDto.builder()
                                .pageInfo(PageInfo.of(bookmarkPage))
                                .sortInfo(SortInfo.of(bookmarkPage))
                                .folderId(folder.getId())
                                .folderName(folder.getFolderName())
                                .bookmarks(bookmarkDetails)
                                .build();
        }

        @Override
        public IsBookmarkedBookmarkFolderListResponseDto getFoldersWithBookmarkStatus(Long userId, Long jobPostingId) {
                // 1. 해당 유저의 모든 북마크 폴더 조회
                List<JobBookmarkFolder> allFolders = jobBookmarkFolderRepository.findAllByUserId(userId);

                // 2. 해당 공고가 포함된 폴더 ID 리스트 조회
                List<Long> bookmarkedFolderIds = jobBookmarkRepository.findFolderIdsByJobPostingId(userId,
                                jobPostingId);
                Set<Long> bookmarkedFolderSet = new HashSet<>(bookmarkedFolderIds);

                // 3. 개별 DTO 생성 후 리스트 DTO로 래핑
                List<IsBookmarkedBookmarkFolderResponseDto> dtoList = allFolders.stream()
                                .map(folder -> IsBookmarkedBookmarkFolderResponseDto.of(
                                                folder,
                                                bookmarkedFolderSet.contains(folder.getId())))
                                .toList();

                return IsBookmarkedBookmarkFolderListResponseDto.from(dtoList);
        }

}
