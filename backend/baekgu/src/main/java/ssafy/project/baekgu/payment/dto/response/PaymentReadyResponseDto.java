package ssafy.project.baekgu.payment.dto.response;

import lombok.Builder;

@Builder
public record PaymentReadyResponseDto(
        String orderId,
        Long amount,
        String orderName
) {
}
