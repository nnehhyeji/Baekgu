package ssafy.project.baekgu.payment.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import ssafy.project.baekgu.payment.entity.PromotionCode;
import ssafy.project.baekgu.payment.entity.PromotionHistory;
import ssafy.project.baekgu.user.entity.User;

@Repository
public interface PromotionHistoryRepository extends JpaRepository<PromotionHistory, Long> {

    boolean existsByUserIdAndPromotionCode(Long user_id, PromotionCode promotionCode);

}
