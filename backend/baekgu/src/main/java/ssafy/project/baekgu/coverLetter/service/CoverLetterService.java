package ssafy.project.baekgu.coverLetter.service;

import java.util.List;
import org.springframework.data.domain.Pageable;
import ssafy.project.baekgu.coverLetter.dto.request.AnswerContentUpdateRequestDto;
import ssafy.project.baekgu.coverLetter.dto.response.AnswerContentResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.AnswerVersionDetailResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.AnswerVersionListResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterListResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterNameUpdateResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterStatusUpdateResponseDto;
import ssafy.project.baekgu.coverLetter.dto.response.QuestionDetailResponseDto;
import ssafy.project.baekgu.coverLetter.entity.CoverLetterStatus;

public interface CoverLetterService {

    CoverLetterListResponseDto getMyCoverLetters(Long userId, String status, Pageable pageable);

    CoverLetterResponseDto createCoverLetter(Long userId, Long jobPostingId);

    CoverLetterNameUpdateResponseDto updateCoverLetterName(Long userId, Long coverLetterId, String name);

    CoverLetterStatusUpdateResponseDto updateCoverLetterStatus(Long userId, Long coverLetterId, CoverLetterStatus status);

    CoverLetterResponseDto getCoverLetterQuestions(Long userId, Long coverLetterId);

    QuestionDetailResponseDto getQuestionDetail(Long userId, Long coverLetterId, Long questionId);

    AnswerVersionListResponseDto getAnswerVersions(Long userId, Long coverLetterId, Long questionId);

    AnswerVersionDetailResponseDto getAnswerVersionDetail(Long userId, Long coverLetterId, Long questionId, Long versionId);

    AnswerContentResponseDto updateAnswerContent(
        Long userId, Long coverLetterId, Long questionId, Long versionId, AnswerContentUpdateRequestDto contentUpdateRequest
    );
}
