package ssafy.project.baekgu.coverLetter.dto.response;

import org.springframework.data.domain.Page;
import ssafy.project.baekgu.common.utils.PageInfo;
import ssafy.project.baekgu.common.utils.SortInfo;

import java.util.List;

public record CoverLetterListResponseDto(
    PageInfo page,
    SortInfo sort,
    List<CoverLetterResponseDto> coverLetters
) {
    public static CoverLetterListResponseDto from(Page<CoverLetterResponseDto> page) {
        return new CoverLetterListResponseDto(
            PageInfo.of(page),
            SortInfo.of(page),
            page.getContent()
        );
    }
}
