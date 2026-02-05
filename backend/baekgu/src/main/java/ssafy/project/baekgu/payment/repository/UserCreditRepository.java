package ssafy.project.baekgu.payment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.payment.entity.Payment;
import ssafy.project.baekgu.payment.entity.UserCredit;
import ssafy.project.baekgu.user.entity.User;

import java.util.Optional;

public interface UserCreditRepository extends JpaRepository<UserCredit, Long> {

    Optional<UserCredit> findByUserId(Long userId);
}
