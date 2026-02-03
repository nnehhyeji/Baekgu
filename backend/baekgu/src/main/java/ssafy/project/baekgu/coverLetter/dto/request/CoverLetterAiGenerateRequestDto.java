package ssafy.project.baekgu.coverLetter.dto.request;


import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class CoverLetterAiGenerateRequestDto {
    @NotNull(message = "singleAnalysisId는 필수입니다.")
    private Long singleAnalysisId;

    // 기존 내용이 없을 수도 있으므로 null 허용
    private String content;

    private String userPrompt;
}
