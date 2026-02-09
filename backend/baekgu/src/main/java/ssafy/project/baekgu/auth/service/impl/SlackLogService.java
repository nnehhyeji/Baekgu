package ssafy.project.baekgu.auth.service.impl;

import ch.qos.logback.classic.Level;
import ch.qos.logback.classic.spi.ILoggingEvent;
import lombok.RequiredArgsConstructor;
import org.slf4j.MDC;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import ssafy.project.baekgu.common.utils.Commons;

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
        Map<String, String> mdcMap = event.getMDCPropertyMap();

        Level level = event.getLevel();
        String message = event.getFormattedMessage();
        String time = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));

        String uri = mdcMap.getOrDefault("request_uri", "N/A");
        String ip = mdcMap.getOrDefault("user_ip", "N/A");
        String nickname = mdcMap.getOrDefault("user_nickname", "비회원(GUEST)");
        String count = mdcMap.getOrDefault("violation_count", "0");

        Map<String, Object> body = new HashMap<>();
        List<Map<String, Object>> attachments = new ArrayList<>();
        Map<String, Object> attachment = new HashMap<>();

        if (level.isGreaterOrEqual(Level.WARN)) {
            attachment.put("color", level.equals(Level.ERROR) ? "#FF0000" : "#FFCC00"); // Red or Yellow
            attachment.put("title", "🚨 [" + level + "] 보안 위반 및 시스템 경고");

            StringBuilder sb = new StringBuilder();
            sb.append("*발생 시간:* ").append(time).append("\n");
            sb.append("*접속 유저:* *").append(nickname).append("*\n");
            sb.append("*위반 횟수:* `").append(count).append(" / ").append(Commons.MAX_ATTEMPTS).append("` ⚠️\n");
            sb.append("*클라이언트 IP:* `").append(ip).append("`\n");
            sb.append("*요청 URI:* `").append(uri).append("`\n");
            sb.append("*상세 내용:* \n```").append(message).append("```");
            attachment.put("text", sb.toString());
        } else {
            attachment.put("color", "#36a64f"); // Green
            attachment.put("title", "👤 일반 유저 활동 로그");

            StringBuilder sb = new StringBuilder();
            sb.append("*활동 시간:* ").append(time).append("\n");
            sb.append("*활동 유저:* *").append(nickname).append("*\n");
            sb.append("*요청 경로:* `").append(uri).append("`\n");
            sb.append("*접속 IP:* `").append(ip).append("`\n");
            sb.append("*활동 내용:* ").append(message);
            attachment.put("text", sb.toString());
        }

        attachments.add(attachment);
        body.put("attachments", attachments);

        try {
            restTemplate.postForEntity(webhookUrl, body, String.class);
        } catch (Exception e) {
            System.err.println("Slack 전송 실패: " + e.getMessage());
        }
    }
}
