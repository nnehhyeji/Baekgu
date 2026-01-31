package ssafy.project.baekgu.coverLetter.service.impl;

import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterListResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterResponseDto;
import ssafy.project.baekgu.coverLetter.repository.CoverLetterRepository;
import ssafy.project.baekgu.coverLetter.service.CoverLetterService;
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.repository.UserRepository;

@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class CoverLetterServiceImpl implements CoverLetterService {

    private final UserRepository userRepository;
    private final CoverLetterRepository coverLetterRepository;

    @Override
    public CoverLetterListResponseDto getMyCoverLetters(Long userId, String status, Pageable pageable) {

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new CustomException("user ID에 해당하는 데이터가 DB에 없습니다.", ErrorCode.USER_NOT_FOUND));

        Page<CoverLetterResponseDto> coverLetterPage = coverLetterRepository.findCoverLetterList(userId, status, pageable);
        List<CoverLetterResponseDto> coverLetterList = coverLetterPage.getContent();

        return new CoverLetterListResponseDto(coverLetterPage.getTotalElements(), coverLetterList);
    }
}
