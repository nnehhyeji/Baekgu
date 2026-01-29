package ssafy.project.baekgu.ai.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ssafy.project.baekgu.ai.dto.response.CoreFeatureListResponseDto;
import ssafy.project.baekgu.ai.dto.response.SingleAnalysisDetailResponseDto;
import ssafy.project.baekgu.ai.entity.CoreFeature;
import ssafy.project.baekgu.ai.entity.SingleAnalysis;
import ssafy.project.baekgu.ai.repository.CoreFeatureRepository;
import ssafy.project.baekgu.ai.repository.SingleAnalysisRepository;
import ssafy.project.baekgu.ai.service.SingleAnalysisService;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.user.repository.SocialAccountRepository;
import ssafy.project.baekgu.user.repository.UserRepository;

import java.util.List;


@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class SingleAnalysisServiceImpl implements SingleAnalysisService {

    private final UserRepository userRepository;
    private final CoreFeatureRepository coreFeatureRepository;
    private final SocialAccountRepository socialAccountRepository;
    private final SingleAnalysisRepository singleAnalysisRepository;


    @Override
    @Transactional(readOnly = true)
    public SingleAnalysisDetailResponseDto getSingleAnalysisDetail(Long userId, Long singleAnalysisId) {

        SingleAnalysis singleAnalysis = singleAnalysisRepository.findById(singleAnalysisId)
                .orElseThrow(() -> new CustomException("해당하는 단일 분석을 찾을 수 없습니다.", ErrorCode.ANALYSIS_NOT_FOUND));

        if (!singleAnalysis.getUser().getId().equals(userId)) {
            throw new CustomException("접근 권한이 없습니다.", ErrorCode.ACCESS_DENIED);
        }

        List<CoreFeature> features = coreFeatureRepository.findAllByAnalysisIdId(singleAnalysisId);
        CoreFeatureListResponseDto featureListResponseDto = CoreFeatureListResponseDto.from(features);

        return SingleAnalysisDetailResponseDto.of(singleAnalysis, featureListResponseDto);
    }
}
