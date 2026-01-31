package ssafy.project.baekgu.coverLetter.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;
import ssafy.project.baekgu.coverLetter.entity.CoverLetterStatus;

@Getter
@NoArgsConstructor
public class CoverLetterStatusUpdateRequestDto {

    @NotNull(message = "자소서 상태는 필수입니다.")
    private CoverLetterStatus status;
}
