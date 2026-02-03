package ssafy.project.baekgu.job.service.impl;

import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ssafy.project.baekgu.chat.repository.ChatMemberRepository;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.coverLetter.repository.CoverLetterRepository;
import ssafy.project.baekgu.job.dto.condition.JobPostingSearchCond;
import ssafy.project.baekgu.job.dto.response.JobPostingListResponseDto;
import ssafy.project.baekgu.job.dto.response.JobPostingResponseDto;
import ssafy.project.baekgu.job.dto.response.RecommendationReasonResponseDto;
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

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.JsonNode;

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

        RecommendationReason recommendationReason = recommendationReasonRepository.findFirstByUser_IdAndJobPosting_IdOrderByIdDesc(userId, jobPostingId)
            .orElseThrow(() -> new CustomException("추천 정보를 찾을 수 없습니다.", ErrorCode.NOT_FOUND));

        // 추천 이유가 db에 없으므로 AI를 돌림
        if(recommendationReason != null && recommendationReason.getRecommendationReason() == null) {
            Long reportId = customUserReportRepository.findFirstByUserIdOrderByIdDesc(userId)
                .map(ssafy.project.baekgu.ai.entity.CustomUserReport::getId)
                .orElse(null);

            if (reportId == null) {
                // 리포트가 없으므로 실패
                throw new CustomException("사용자의 분석 리포트가 없습니다. 먼저 분석을 진행해주세요.", ErrorCode.ANALYSIS_NOT_FOUND);
            }

            try {
                log.info("Sending request to FastAPI: url={}, reportId={}, jobPostingId={}", reportId, jobPostingId);

                FastApiReasonRequestDto requestDto = new FastApiReasonRequestDto(reportId, jobPostingId);
                
                String rawResponse = webClient.post()
                    .uri("/fastapi/v1/reason")
                    .bodyValue(requestDto)
                    .retrieve()
                    .bodyToMono(String.class)
                    .block();


                String reason = null;
                if (rawResponse != null && !rawResponse.isBlank()) {
                    ObjectMapper objectMapper = new ObjectMapper();
                    JsonNode rootNode = objectMapper.readTree(rawResponse);
                    if (rootNode.has("reason")) {
                        reason = rootNode.get("reason").asText();
                    }
                }

                if (reason != null && !reason.isBlank()) {
                    // 백엔드에서 DB 저장하지 않고 바로 반환
                    return new RecommendationReasonResponseDto(recommendationReason.getScore(), reason);
                } else {
                    // 응답이 없거나 파싱 실패 시, DB에서 최신 데이터 다시 조회 (FastAPI가 DB 저장했을 가능성 염두)

                    String foundReason = null;
                    for (int i = 0; i < 3; i++) {
                        try {
                            Thread.sleep(1000); // 1초 대기
                        } catch (InterruptedException e) {
                            Thread.currentThread().interrupt();
                        }

                        RecommendationReason failedCheck = recommendationReasonRepository.findFirstByUser_IdAndJobPosting_IdOrderByIdDesc(userId, jobPostingId)
                            .orElse(null);
                        
                        if (failedCheck != null && failedCheck.getRecommendationReason() != null) {
                            foundReason = failedCheck.getRecommendationReason();
                            break;
                        }
                    }

                    if (foundReason != null) {
                        return new RecommendationReasonResponseDto(recommendationReason.getScore(), foundReason);
                    } else {
                         return new RecommendationReasonResponseDto(recommendationReason.getScore(), "AI 추천 사유를 불러오지 못했습니다.");
                    }
                }
            } catch (CustomException e) {
                throw e;
            } catch (Exception e) {
               log.error("Failed to fetch recommendation reason from FastAPI", e);
               throw new CustomException("AI 서버 연동 중 오류가 발생했습니다: " + e.getMessage(), ErrorCode.INTERNAL_SERVER_ERROR);
            }
        }

        return new RecommendationReasonResponseDto(recommendationReason.getScore(), recommendationReason.getRecommendationReason());
    }


}
