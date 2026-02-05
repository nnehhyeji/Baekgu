package ssafy.project.baekgu.payment.entity;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public enum PromotionCode {

    SSAFY14("SSAFY14", 50000L),
    WELCOME_CREDIT("WELCOME", 10000L);

    private final String promotionCodeName;
    private final Long promotionAddCount;

    public static PromotionCode fromCodeName(String codeName) {
        for (PromotionCode pc : values()) {
            if (pc.promotionCodeName.equals(codeName)) {
                return pc;
            }
        }
        return null;
    }
}