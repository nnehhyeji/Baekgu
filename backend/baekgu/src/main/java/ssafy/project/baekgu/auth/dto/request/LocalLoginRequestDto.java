package ssafy.project.baekgu.auth.dto.request;

import lombok.*;

@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class LocalLoginRequestDto {

    private String email;

    private String password;

}
