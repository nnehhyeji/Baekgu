package ssafy.project.baekgu.payment.dto.response;

import lombok.Builder;

@Builder
public record AddCreditResponseDto(
        Long creditAmount
) {
}
