package ssafy.project.baekgu.payment.dto.request;

import lombok.*;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PaymentConfirmRequestDto {
    private String paymentKey; // 토스에서 발급한 결제 고유 키
    private String orderId;    // 우리가 생성한 주문 번호
    private Long amount;       // 결제 금액
}
