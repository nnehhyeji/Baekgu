package ssafy.project.baekgu.auth.service.impl;

import ch.qos.logback.classic.Level;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.UnsynchronizedAppenderBase;

public class SlackLogAppender extends UnsynchronizedAppenderBase<ILoggingEvent> {

    private volatile boolean springInitialized = false;

    @Override
    protected void append(ILoggingEvent eventObject) {
        if (eventObject.getLevel().isGreaterOrEqual(Level.INFO)) {
            try {
                // Spring ApplicationContext가 준비될 때까지 체크
                if (!springInitialized) {
                    if (ApplicationContextProvider.isInitialized()) {
                        springInitialized = true;
                    } else {
                        // Spring 초기화 전이면 조용히 스킵
                        return;
                    }
                }

                SlackLogService slackLogService = ApplicationContextProvider.getBean(SlackLogService.class);
                if (slackLogService != null) {
                    slackLogService.sendSlackMessage(eventObject);
                }
            } catch (Exception e) {
                // Logback appender에서 예외 발생하면 로깅 시스템 자체가 죽을 수 있으니 조용히 처리
                // 개발 중 디버깅이 필요하면 주석 해제
                // addError("Failed to send slack message", e);
            }
        }
    }
}