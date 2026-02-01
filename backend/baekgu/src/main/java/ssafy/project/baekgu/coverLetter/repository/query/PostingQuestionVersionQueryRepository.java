package ssafy.project.baekgu.coverLetter.repository.query;

import java.util.Optional;
import ssafy.project.baekgu.coverLetter.dto.response.AnswerVersionDetailResponseDto;

public interface PostingQuestionVersionQueryRepository {

    Optional<AnswerVersionDetailResponseDto> findAnswerVersionDetail(Long userId, Long coverLetterId, Long questionId, Long versionId);
}
