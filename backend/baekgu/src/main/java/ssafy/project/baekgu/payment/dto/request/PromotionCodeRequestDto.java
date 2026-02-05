package ssafy.project.baekgu.payment.dto.request;

import lombok.*;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PromotionCodeRequestDto {

    private String promotionCode;

}
