package ssafy.project.baekgu.auth.service.impl;

import ch.qos.logback.classic.spi.ILoggingEvent;
import lombok.RequiredArgsConstructor;
import org.slf4j.MDC;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class SlackLogService {

    @Value("${slack.webhook-url}")
    private String webhookUrl;

    private final RestTemplate restTemplate;

    public void sendSlackMessage(ILoggingEvent event) {
        String level = event.getLevel().toString();
        String message = event.getFormattedMessage();
        String time = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
        String uri = MDC.get("request_uri");

        Map<String, Object> body = new HashMap<>();
        List<Map<String, Object>> attachments = new ArrayList<>();
        Map<String, Object> attachment = new HashMap<>();

        attachment.put("color", level.equals("ERROR") ? "#FF0000" : "#FFCC00"); // 에러는 빨강, 경고는 노랑
        attachment.put("title", "🚨 [" + level + "] 백구 서비스 로그 발생");

        StringBuilder sb = new StringBuilder();
        sb.append("*발생 시간:* ").append(time).append("\n");
        sb.append("*요청 URI:* ").append(uri != null ? uri : "N/A").append("\n");
        sb.append("*로그 내용:* \n```").append(message).append("```");

        attachment.put("text", sb.toString());
        attachments.add(attachment);
        body.put("attachments", attachments);

        restTemplate.postForEntity(webhookUrl, body, String.class);
    }
}