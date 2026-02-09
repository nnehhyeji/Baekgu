package ssafy.project.baekgu.user.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import ssafy.project.baekgu.user.entity.BlackListUser;

@Repository
public interface BlackListUserRepository extends JpaRepository<BlackListUser, Long> {

    boolean existsByEmail(String email);

    boolean existsByUserId(Long userId);

}
