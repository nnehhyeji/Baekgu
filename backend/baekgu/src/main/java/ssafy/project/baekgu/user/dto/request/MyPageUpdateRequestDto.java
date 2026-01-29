package ssafy.project.baekgu.user.dto.request;

import lombok.Builder;

@Builder
public record MyPageUpdateRequestDto(
        String description,
        String team,
        String nickname,
        String password,
        String phoneNumber
) {
}
