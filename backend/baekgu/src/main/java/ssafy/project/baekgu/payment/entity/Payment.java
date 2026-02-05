package ssafy.project.baekgu.payment.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import ssafy.project.baekgu.user.entity.User;

@Entity
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Table(name = "payments")
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @NotNull
    @Column(name = "order_id")
    private Long order;

    @Column(name = "payment_key")
    private String paymentKey;

    @NotNull
    @Column(name = "amount")
    private Long amount;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "pay_status")
    private PayStatus payStatus;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "method")
    private PaymentMethod method;

    public void completePayment(String paymentKey) {
        this.paymentKey = paymentKey;
        this.payStatus = PayStatus.DONE;
    }

}