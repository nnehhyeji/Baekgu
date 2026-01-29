package ssafy.project.baekgu.ai.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotNull;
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

    @JsonProperty("owner_list")
    private List<String> ownerList;

    @JsonProperty("repo_list")
    private List<String> repoList;

    @JsonProperty("user_input_list")
    private List<String> userInputList;

    /**
     * 정적 팩토리 메서드: userId와 프론트 DTO를 결합
     */
    public static MultiAnalysisRequestDto of(Long userId, MultiAnalysisRequestDto dto) {
        return MultiAnalysisRequestDto.builder()
                .userId(userId)
                .ownerList(dto.getOwnerList())
                .repoList(dto.getRepoList())
                .userInputList(dto.getUserInputList())
                .build();
    }
}
