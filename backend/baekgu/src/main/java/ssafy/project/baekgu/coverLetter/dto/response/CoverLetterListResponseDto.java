package ssafy.project.baekgu.coverLetter.dto.response;

import java.util.List;

public record CoverLetterListResponseDto(
    Long coverLetterCount,
    List<CoverLetterResponseDto> coverLetters
) {
    public static CoverLetterListResponseDto from(Long coverLetterCount, List<CoverLetterResponseDto> coverLetterResponseDto) {
        return new CoverLetterListResponseDto(coverLetterCount, coverLetterResponseDto);
    }
}
