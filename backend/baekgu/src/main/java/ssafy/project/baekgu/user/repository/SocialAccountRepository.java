package ssafy.project.baekgu.user.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import ssafy.project.baekgu.user.entity.SocialAccount;
import ssafy.project.baekgu.user.entity.User;

import java.util.Optional;

@Repository
public interface SocialAccountRepository extends JpaRepository<SocialAccount, Long> {

    Optional<SocialAccount> findByUserIdAndProvider(Long userId, String provider);
    Optional<SocialAccount> findByUserId(Long userId);
    Optional<SocialAccount> findByProviderAndProviderUser(String provider, Long providerUser);
}

