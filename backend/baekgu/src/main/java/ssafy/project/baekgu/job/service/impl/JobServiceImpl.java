package ssafy.project.baekgu.job.service.impl;

import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ssafy.project.baekgu.chat.repository.ChatMemberRepository;
import ssafy.project.baekgu.chat.repository.ChatRoomRepository;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.coverLetter.repository.CoverLetterRepository;
import ssafy.project.baekgu.job.dto.condition.JobPostingSearchCond;
import ssafy.project.baekgu.job.dto.response.JobPostingListResponseDto;
import ssafy.project.baekgu.job.dto.response.JobPostingResponseDto;
import ssafy.project.baekgu.job.dto.response.RecommendationReasonResponseDto;
import ssafy.project.baekgu.job.entity.CareerType;
import ssafy.project.baekgu.job.entity.CompanyType;
import ssafy.project.baekgu.job.entity.JobPosting;
import ssafy.project.baekgu.job.entity.RecommendationReason;
import ssafy.project.baekgu.job.repository.JobBookmarkRepository;
import ssafy.project.baekgu.job.repository.JobPostingRepository;
import ssafy.project.baekgu.job.repository.RecommendationReasonRepository;
import ssafy.project.baekgu.job.service.JobService;
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.repository.UserRepository;

@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class JobServiceImpl implements JobService {

    private final UserRepository userRepository;
    private final JobPostingRepository jobPostingRepository;
    private final JobBookmarkRepository jobBookmarkRepository;
    private final RecommendationReasonRepository recommendationReasonRepository;
    private final ChatMemberRepository chatMemberRepository;
    private final CoverLetterRepository coverLetterRepository;


    @Override
    public JobPostingResponseDto getJobPostingDetail(Long userId, Long jobPostingId) {

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new CustomException("user ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.USER_NOT_FOUND));

        JobPosting jobPosting = jobPostingRepository.findById(jobPostingId)
            .orElseThrow(() -> new CustomException("jobPosting ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.JOB_POSTING_NOT_FOUND));

        jobPosting.increaseViewCount();
        long bookmarkCount = jobBookmarkRepository.countByJobPostingId_Id(jobPostingId);

        boolean isBookmarked =
            jobBookmarkRepository.existsByJobPostingId_IdAndJobBookmarkFolderId_UserId(
                jobPostingId,
                userId
            );

        boolean isChatJoined =
            chatMemberRepository
                .existsByChatRoom_JobPosting_IdAndUser_IdAndIsParticipatedTrue(jobPostingId, userId);

        Long myCoverLetterId = coverLetterRepository.findByUser_IdAndJobPosting_Id(userId, jobPostingId)
            .map(ssafy.project.baekgu.coverLetter.entity.CoverLetter::getId)
            .orElse(null);

        return JobPostingResponseDto.from(jobPosting, bookmarkCount, isBookmarked, isChatJoined, myCoverLetterId);
    }

    @Override
    public JobPostingListResponseDto searchJobPosting(JobPostingSearchCond cond) {

        if(cond.userId() == null) {
            throw new CustomException("user ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.USER_NOT_FOUND);
        }

        List<JobPostingResponseDto> jobPostingResponseDtos = jobPostingRepository.searchJobPosting(cond);

        return JobPostingListResponseDto.from(jobPostingResponseDtos);
    }

    @Override
    public RecommendationReasonResponseDto getRecommendationReason(Long userId, Long jobPostingId) {

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new CustomException("user ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.USER_NOT_FOUND));

        RecommendationReason recommendationReason = recommendationReasonRepository.findByUser_IdAndJobPosting_Id(userId, jobPostingId)
            .orElse(null);

        // 추천 이유가 db에 없으므로 AI를 돌림
        if(recommendationReason == null) {
            
        }

        return new RecommendationReasonResponseDto(recommendationReason.getRecommendationReason());
    }


}
