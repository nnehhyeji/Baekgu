package ssafy.project.baekgu;

import co.elastic.apm.attach.ElasticApmAttacher;
import jakarta.annotation.PostConstruct;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.util.HashMap;
import java.util.Map;

@SpringBootApplication
public class BaekguApplication {

//	@PostConstruct
//	public void init() {
//		// Elastic APM Agent 설정
//		Map<String, String> apmConfig = new HashMap<>();
//
//		// 환경변수에서 가져오거나 기본값 사용
//		apmConfig.put("service_name",
//				System.getenv().getOrDefault("ELASTIC_APM_SERVICE_NAME", "baekgu-backend"));
//
//		apmConfig.put("server_url",
//				System.getenv().getOrDefault("ELASTIC_APM_SERVER_URL", "http://apm-server:8200"));
//
//		apmConfig.put("application_packages",
//				System.getenv().getOrDefault("ELASTIC_APM_APPLICATION_PACKAGES", "ssafy.project.baekgu"));
//
//		apmConfig.put("environment",
//				System.getenv().getOrDefault("ELASTIC_APM_ENVIRONMENT", "production"));
//
//		apmConfig.put("log_level",
//				System.getenv().getOrDefault("ELASTIC_APM_LOG_LEVEL", "INFO"));
//
//		// APM Agent 활성화
//		ElasticApmAttacher.attach(apmConfig);
//
//		System.out.println("✅ Elastic APM Agent attached successfully!");
//	}

	public static void main(String[] args) {
		SpringApplication.run(BaekguApplication.class, args);
	}

}
