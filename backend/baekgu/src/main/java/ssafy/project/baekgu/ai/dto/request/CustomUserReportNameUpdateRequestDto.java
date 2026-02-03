package ssafy.project.baekgu.ai.dto.request;

import lombok.*;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CustomUserReportNameUpdateRequestDto {

    private String updateReportName;

}
