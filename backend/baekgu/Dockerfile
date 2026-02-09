########## 1) Build Stage ##########
FROM gradle:8.5-jdk17 AS builder
WORKDIR /app
COPY gradlew ./
COPY gradle ./gradle
COPY build.gradle* settings.gradle* gradle.properties* ./
COPY . .
RUN chmod +x gradlew
RUN --mount=type=cache,target=/home/gradle/.gradle \
    ./gradlew --no-daemon clean bootJar -x test

########## 2) Runtime Stage ##########
FROM eclipse-temurin:17-jre-jammy
WORKDIR /app

# Non-root 사용자 설정
RUN groupadd -g 10001 app \
 && useradd -m -u 10001 -g 10001 -s /usr/sbin/nologin appuser \
 && mkdir -p /app/logs \
 && chown -R appuser:app /app

# Elastic APM 관련 설정 모두 삭제 (wget 등 제거)
COPY --from=builder --chown=appuser:app /app/build/libs/*.jar /app/app.jar

USER appuser
EXPOSE 8080

# JVM 옵션에서 APM 에이전트 제거
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:InitialRAMPercentage=25 -Dfile.encoding=UTF-8"

ENTRYPOINT ["java","-jar","/app/app.jar"]