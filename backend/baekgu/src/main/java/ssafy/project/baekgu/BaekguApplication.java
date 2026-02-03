package ssafy.project.baekgu;

import co.elastic.apm.attach.ElasticApmAttacher;
import jakarta.annotation.PostConstruct;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.util.HashMap;
import java.util.Map;

@SpringBootApplication
public class BaekguApplication {

	@PostConstruct
	public void init() {
		Map<String, String> apmConfiguration = new HashMap<>();
		apmConfiguration.put("server_url", "http://apm-server:8200");
		apmConfiguration.put("service_name", "baekgu-backend");
		apmConfiguration.put("environment", "production");
		apmConfiguration.put("application_packages", "ssafy.project.baekgu");
		apmConfiguration.put("log_level", "INFO");

		ElasticApmAttacher.attach(apmConfiguration);
	}

	public static void main(String[] args) {
		SpringApplication.run(BaekguApplication.class, args);
	}

}
