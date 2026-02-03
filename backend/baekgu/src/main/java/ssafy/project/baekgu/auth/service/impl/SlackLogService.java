package ssafy.project.baekgu.auth.service.impl;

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
        // 로그 이벤트 발생 당시의 MDC 맵을 가져옴 [핵심 수정]
        Map<String, String> mdcMap = event.getMDCPropertyMap();

        String level = event.getLevel().toString();
        String message = event.getFormattedMessage();
        String time = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));

        // MDC에서 데이터 추출 (없을 경우를 대비해 기본값 설정)
        String uri = mdcMap.getOrDefault("request_uri", "N/A");
        String ip = mdcMap.getOrDefault("user_ip", "N/A");
        String nickname = mdcMap.getOrDefault("user_nickname", "비회원(GUEST)");
        String count = mdcMap.getOrDefault("violation_count", "0");

        Map<String, Object> body = new HashMap<>();
        List<Map<String, Object>> attachments = new ArrayList<>();
        Map<String, Object> attachment = new HashMap<>();

        attachment.put("color", level.equals("ERROR") ? "#FF0000" : "#FFCC00");
        attachment.put("title", "🚨 [" + level + "] 보안 위반 및 시스템 로그");

        StringBuilder sb = new StringBuilder();
        sb.append("*발생 시간:* ").append(time).append("\n");
        sb.append("*접속 유저:* ").append(nickname).append("\n");
        sb.append("*클라이언트 IP:* `").append(ip).append("`\n");
        sb.append("*요청 URI:* `").append(uri).append("`\n");
        sb.append("*위반 횟수:* ").append(count).append(" / ").append(Commons.MAX_ATTEMPTS).append("\n");
        sb.append("*로그 내용:* \n```").append(message).append("```");

        attachment.put("text", sb.toString());
        attachments.add(attachment);
        body.put("attachments", attachments);

        restTemplate.postForEntity(webhookUrl, body, String.class);
    }

//    public void sendSlackMessage(ILoggingEvent event) {
//        String level = event.getLevel().toString();
//        String message = event.getFormattedMessage();
//        String time = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
//        String uri = MDC.get("request_uri");
//
//        Map<String, Object> body = new HashMap<>();
//        List<Map<String, Object>> attachments = new ArrayList<>();
//        Map<String, Object> attachment = new HashMap<>();
//
//        attachment.put("color", level.equals("ERROR") ? "#FF0000" : "#FFCC00"); // 에러는 빨강, 경고는 노랑
//        attachment.put("title", "🚨 [" + level + "] 백구 서비스 로그 발생");
//
//        StringBuilder sb = new StringBuilder();
//        sb.append("*발생 시간:* ").append(time).append("\n");
//        sb.append("*요청 URI:* ").append(uri != null ? uri : "N/A").append("\n");
//        sb.append("*로그 내용:* \n```").append(message).append("```");
//
//        attachment.put("text", sb.toString());
//        attachments.add(attachment);
//        body.put("attachments", attachments);
//
//        restTemplate.postForEntity(webhookUrl, body, String.class);
//    }
}