package ssafy.project.baekgu.coverLetter.repository.query;

import java.util.List;
import org.springframework.data.domain.Pageable;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterResponseDto;

public interface CoverLetterQueryRepository {

    List<CoverLetterResponseDto> findCoverLetterList(Long userId, String status, Pageable pageable);

}
