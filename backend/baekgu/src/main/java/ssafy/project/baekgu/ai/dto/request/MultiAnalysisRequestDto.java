package ssafy.project.baekgu.ai.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.util.List;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class MultiAnalysisRequestDto {

    @JsonProperty("user_id")
    private Long userId;

    @JsonProperty("report_id")
    private Long reportId;

    @JsonProperty("owner_list")
    @Size(min = 1, max = 3)
    private List<String> ownerList;

    @JsonProperty("repo_list")
    @Size(min = 1, max = 3)
    private List<String> repoList;

    @JsonProperty("user_input_list")
    private List<String> userInputList;

    @JsonProperty("position_list")
    private List<String> positionList;

    @JsonProperty("framework_list")
    private List<String> frameworkList;

    @JsonProperty("access_token")
    private String accessToken;

    /**
     * 정적 팩토리 메서드: 프론트 DTO에 서버에서 추출한 userId와 accessToken을 결합
     */
    public static MultiAnalysisRequestDto of(Long userId, String accessToken, MultiAnalysisRequestDto dto, Long reportId) {
        return MultiAnalysisRequestDto.builder()
                .userId(userId)
                .reportId(reportId)
                .accessToken(accessToken) // 프론트에서 준 토큰이 있다면 그대로, 없다면 서버꺼 사용 가능
                .ownerList(dto.getOwnerList())
                .repoList(dto.getRepoList())
                .userInputList(dto.getUserInputList())
                .positionList(dto.getPositionList())
                .frameworkList(dto.getFrameworkList())
                .build();
    }
}