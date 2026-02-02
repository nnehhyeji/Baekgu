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
import ssafy.project.baekgu.ai.repository.CustomUserReportRepository;
import org.springframework.web.reactive.function.client.WebClient;
import ssafy.project.baekgu.job.dto.request.FastApiReasonRequestDto;
import ssafy.project.baekgu.job.dto.response.FastApiReasonResponseDto;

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
    private final CustomUserReportRepository customUserReportRepository;
    private final WebClient webClient;


    @Override
    public JobPostingResponseDto getJobPostingDetail(Long userId, Long jobPostingId) {

        JobPosting jobPosting = jobPostingRepository.findById(jobPostingId)
            .orElseThrow(() -> new CustomException("jobPosting ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.JOB_POSTING_NOT_FOUND));

        jobPosting.increaseViewCount();
        long bookmarkCount = jobBookmarkRepository.countByJobPostingId_Id(jobPostingId);

        boolean isBookmarked = false;
        boolean isChatJoined = false;

        if(userId != null) {
            isBookmarked =
                jobBookmarkRepository.existsByJobPostingId_IdAndJobBookmarkFolderId_UserId(
                    jobPostingId,
                    userId
                );

            isChatJoined =
                chatMemberRepository
                    .existsByChatRoom_JobPosting_IdAndUser_IdAndIsParticipatedTrue(jobPostingId,
                        userId);
        }

        Long myCoverLetterId = coverLetterRepository.findByUser_IdAndJobPosting_Id(userId, jobPostingId)
            .map(ssafy.project.baekgu.coverLetter.entity.CoverLetter::getId)
            .orElse(null);

        return JobPostingResponseDto.from(jobPosting, bookmarkCount, isBookmarked, isChatJoined, myCoverLetterId);
    }

    @Override
    public JobPostingListResponseDto searchJobPosting(Long userId, JobPostingSearchCond cond) {

        List<JobPostingResponseDto> jobPostingResponseDtos = jobPostingRepository.searchJobPosting(userId, cond);

        return JobPostingListResponseDto.from(jobPostingResponseDtos);
    }

    @Override
    public RecommendationReasonResponseDto getRecommendationReason(Long userId, Long jobPostingId) {

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new CustomException("user ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.USER_NOT_FOUND));

        RecommendationReason recommendationReason = recommendationReasonRepository.findByUser_IdAndJobPosting_Id(userId, jobPostingId)
            .orElseThrow(() -> new CustomException("추천 정보를 찾을 수 없습니다.", ErrorCode.NOT_FOUND));

        // 추천 이유가 db에 없으므로 AI를 돌림
        if(recommendationReason != null && recommendationReason.getRecommendationReason() == null) {
            Long reportId = customUserReportRepository.findFirstByUserIdOrderByCreatedAtDesc(userId)
                .orElse(null);

            if (reportId != null) {
                try {
                    FastApiReasonRequestDto requestDto = new FastApiReasonRequestDto(reportId, jobPostingId);
                    
                    FastApiReasonResponseDto responseDto = webClient.post()
                        .uri("/fastapi/v1/reason/")
                        .bodyValue(requestDto)
                        .retrieve()
                        .bodyToMono(FastApiReasonResponseDto.class)
                        .block();

                    if (responseDto != null && responseDto.reason() != null) {
                        recommendationReason.updateRecommendationReason(responseDto.reason());
                        recommendationReasonRepository.save(recommendationReason);
                    }
                } catch (Exception e) {
                   log.error("Failed to fetch recommendation reason from FastAPI", e);
                }
            }
        }

        return new RecommendationReasonResponseDto(recommendationReason.getScore(), recommendationReason.getRecommendationReason());
    }


}
