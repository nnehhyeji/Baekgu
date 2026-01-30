package ssafy.project.baekgu.coverLetter.service;

import java.util.List;
import org.springframework.data.domain.Pageable;
import ssafy.project.baekgu.coverLetter.dto.response.CoverLetterListResponseDto;

public interface CoverLetterService {

    CoverLetterListResponseDto getMyCoverLetters(Long userId, String status, Pageable pageable);

}
