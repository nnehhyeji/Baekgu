package ssafy.project.baekgu.user.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class SendEmailCodeRequestDto {

    @NotBlank(message = "이메일을 입력해주세요.")
    private String email;

}
