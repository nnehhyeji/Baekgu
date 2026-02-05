package ssafy.project.baekgu.payment.dto.request;

import lombok.*;
import ssafy.project.baekgu.payment.entity.PaymentMethod;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PaymentReadyRequestDto {

    private Long amount;
    private PaymentMethod paymentMethod;
}
