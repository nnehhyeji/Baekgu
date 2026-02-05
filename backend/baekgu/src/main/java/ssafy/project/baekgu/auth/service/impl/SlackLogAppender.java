package ssafy.project.baekgu.auth.service.impl;

import ch.qos.logback.classic.Level;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.UnsynchronizedAppenderBase;

public class SlackLogAppender extends UnsynchronizedAppenderBase<ILoggingEvent> {

    private volatile boolean springInitialized = false;

    @Override
    protected void append(ILoggingEvent eventObject) {
        if (eventObject.getLevel().isGreaterOrEqual(Level.WARN)) {
            try {
                String uri = eventObject.getMDCPropertyMap().get("request_uri");

                if (uri == null || uri.isEmpty() || uri.startsWith("/ws")) {
                    return;
                }

                if (!springInitialized) {
                    if (ApplicationContextProvider.isInitialized()) {
                        springInitialized = true;
                    } else {
                        return;
                    }
                }

                SlackLogService slackLogService = ApplicationContextProvider.getBean(SlackLogService.class);
                if (slackLogService != null) {
                    slackLogService.sendSlackMessage(eventObject);
                }
            } catch (Exception e) {
                // 조용히 처리
            }
        }
    }
}