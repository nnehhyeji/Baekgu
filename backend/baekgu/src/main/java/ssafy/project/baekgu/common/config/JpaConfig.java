package ssafy.project.baekgu.common.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@Configuration
@EnableJpaAuditing // 이 설정이 있어야 @CreatedDate가 작동합니다!
public class JpaConfig {
}