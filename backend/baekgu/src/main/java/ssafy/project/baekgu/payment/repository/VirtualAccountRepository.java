package ssafy.project.baekgu.payment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import ssafy.project.baekgu.payment.entity.Payment;

public interface VirtualAccountRepository extends JpaRepository<Payment, Long> {
}
