package ssafy.project.baekgu.coverLetter.service;

import java.util.List;
import org.springframework.data.domain.Pageable;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterListResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterNameUpdateResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterResponseDto;

public interface CoverLetterService {

    CoverLetterListResponseDto getMyCoverLetters(Long userId, String status, Pageable pageable);

    CoverLetterResponseDto createCoverLetter(Long userId, Long jobPostingId);

    CoverLetterNameUpdateResponseDto updateCoverLetterName(Long userId, Long coverLetterId, String name);
}
