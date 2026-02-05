package ssafy.project.baekgu.payment.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.user.entity.User;

@Entity
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Table(name = "user_credits")
public class UserCredit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @NotNull
    @Builder.Default
    @Column(name = "remaining_count")
    private Long remainingCount = 3L;

    public void addCredit(Long count) {
        this.remainingCount += count;
    }

    public void useCredit() {
        if (this.remainingCount <= 0) {
            throw new CustomException("크레딧이 부족합니다.", ErrorCode.BAD_REQUEST);
        }
        this.remainingCount--;
    }
}