package ssafy.project.baekgu.payment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.payment.entity.Payment;
import ssafy.project.baekgu.payment.entity.UserCredit;

public interface UserCreditRepository extends JpaRepository<UserCredit, Long> {
}
