package ssafy.project.baekgu.coverLetter.service;

import org.springframework.data.domain.Pageable;
import ssafy.project.baekgu.coverLetter.dto.request.CoverLetterAiGenerateRequestDto;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterAiResponseDto;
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

    void deleteCoverLetter(Long userId, Long coverLetterId);

    CoverLetterAiResponseDto generateCoverLetterFirstByAi(Long userId, Long coverLetterId, Long questionId, CoverLetterAiGenerateRequestDto aiGenerate);

    CoverLetterAiResponseDto generateCoverLetterReviseByAi(Long userId, Long coverLetterId, Long questionId, CoverLetterAiGenerateRequestDto aiGenerate);

    CoverLetterResponseDto getCoverLetterQuestions(Long userId, Long coverLetterId);

    QuestionDetailResponseDto getQuestionDetail(Long userId, Long coverLetterId, Long questionId);

    AnswerVersionListResponseDto getAnswerVersions(Long userId, Long coverLetterId, Long questionId);

    AnswerVersionDetailResponseDto getAnswerVersionDetail(Long userId, Long coverLetterId, Long questionId, Long versionId);

    AnswerContentResponseDto updateAnswerContent(
        Long userId, Long coverLetterId, Long questionId, Long versionId, AnswerContentUpdateRequestDto contentUpdateRequest
    );

}
