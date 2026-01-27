package ssafy.project.baekgu.job.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.*;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class CreateBookmarkFolderRequestDto {

    @NotBlank(message = "북마크 폴더 이름을 입력해주세요.")
    @Pattern(regexp = "^[가-힣a-zA-Z0-9]{2,10}$",
            message = "올바른 북마크 폴더 이름형식이 아닙니다.")
    private String folderName;

}
