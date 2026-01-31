package ssafy.project.baekgu.coverLetter.service;

import java.util.List;
import org.springframework.data.domain.Pageable;
import ssafy.project.baekgu.coverLetter.dto.request.CoverLetterAiGenerateRequestDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterAiResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterListResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterNameUpdateResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterStatusUpdateResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.QuestionResponseDto;
import ssafy.project.baekgu.coverLetter.entity.CoverLetterStatus;

public interface CoverLetterService {

    CoverLetterListResponseDto getMyCoverLetters(Long userId, String status, Pageable pageable);

    CoverLetterResponseDto createCoverLetter(Long userId, Long jobPostingId);

    CoverLetterNameUpdateResponseDto updateCoverLetterName(Long userId, Long coverLetterId, String name);

    CoverLetterStatusUpdateResponseDto updateCoverLetterStatus(Long userId, Long coverLetterId, CoverLetterStatus status);

    CoverLetterAiResponseDto generateCoverLetterAnswerByAi(Long userId, Long coverLetterId, Long questionId, CoverLetterAiGenerateRequestDto aiGenerate);
}
