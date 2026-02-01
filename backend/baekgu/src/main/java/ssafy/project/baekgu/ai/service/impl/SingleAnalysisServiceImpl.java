package ssafy.project.baekgu.ai.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ssafy.project.baekgu.ai.dto.response.CoreFeatureListResponseDto;
import ssafy.project.baekgu.ai.dto.response.SingleAnalysisDetailResponseDto;
import ssafy.project.baekgu.ai.dto.response.SingleAnalysisSummaryListResponseDto;
import ssafy.project.baekgu.ai.dto.response.SingleAnalysisSummaryResponseDto;
import ssafy.project.baekgu.ai.entity.CoreFeature;
import ssafy.project.baekgu.ai.entity.CustomUserReport;
import ssafy.project.baekgu.ai.entity.SingleAnalysis;
import ssafy.project.baekgu.ai.repository.CoreFeatureRepository;
import ssafy.project.baekgu.ai.repository.CustomUserReportRepository;
import ssafy.project.baekgu.ai.repository.SingleAnalysisRepository;
import ssafy.project.baekgu.ai.service.SingleAnalysisService;
import ssafy.project.baekgu.auth.service.BlackListService;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.repository.SocialAccountRepository;
import ssafy.project.baekgu.user.repository.UserRepository;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Objects;
import java.util.stream.Stream;


@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class SingleAnalysisServiceImpl implements SingleAnalysisService {

    private final ObjectMapper objectMapper; // 이거는 JSON 형식으로 저장할떄 프론트한테 뿌려줄떄 좀 정제해서 뿌려주기 위해 존재,
    private final UserRepository userRepository;
    private final BlackListService blackListService;
    private final CoreFeatureRepository coreFeatureRepository;
    private final SingleAnalysisRepository singleAnalysisRepository;
    private final CustomUserReportRepository customUserReportRepository;

    @Override
    @Transactional(readOnly = true)
    public SingleAnalysisDetailResponseDto getSingleAnalysisDetail(Long userId, Long singleAnalysisId) {
        SingleAnalysis analysis = singleAnalysisRepository.findById(singleAnalysisId)
                .orElseThrow(() -> new CustomException("분석 정보를 찾을 수 없습니다.", ErrorCode.NOT_FOUND));

        List<CoreFeature> features = coreFeatureRepository.findAllByAnalysisIdId(singleAnalysisId);
        CoreFeatureListResponseDto featureListDto = CoreFeatureListResponseDto.from(features);

        // DTO 생성 시 objectMapper 전달
        return SingleAnalysisDetailResponseDto.of(analysis, featureListDto, objectMapper);
    }

    public SingleAnalysisSummaryListResponseDto getSingleAnalysisSummaries(Long userId, Long customUserReportId) {

        CustomUserReport report = customUserReportRepository.findById(customUserReportId)
                .orElseThrow(() -> new CustomException("해당 리포트를 찾을 수 없습니다.", ErrorCode.GITHUB_REPO_NOT_FOUND));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("사용자를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

        if (!report.getUser().getId().equals(userId)) {
            blackListService.reportInvalidAccess(user);
            throw new CustomException("접근 권한이 없습니다.", ErrorCode.ACCESS_DENIED);
        }

        List<Long> analysisIds = Stream.of(report.getAnalysisId1(), report.getAnalysisId2(), report.getAnalysisId3())
                .filter(Objects::nonNull)
                .toList();

        List<SingleAnalysis> analysisList = singleAnalysisRepository.findAllById(analysisIds);

        List<SingleAnalysisSummaryResponseDto> dtoList = analysisList.stream()
                .map(SingleAnalysisSummaryResponseDto::from)
                .toList();

        return SingleAnalysisSummaryListResponseDto.from(dtoList);
    }
}
