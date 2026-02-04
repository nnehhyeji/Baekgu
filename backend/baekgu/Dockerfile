########## 1) Build Stage ##########
FROM gradle:8.5-jdk17 AS builder
WORKDIR /app

# Gradle wrapper / 설정 먼저 복사
COPY gradlew ./
COPY gradle ./gradle
COPY build.gradle* settings.gradle* gradle.properties* ./

# 소스 복사
COPY . .

# gradlew 실행 권한 + Windows 개행 제거
RUN chmod +x gradlew && sed -i 's/\r$//' gradlew

# 🔥 빌드 로그 강제 출력 + profile 차단
ENV SPRING_PROFILES_ACTIVE=build
ENV ELASTIC_APM_ACTIVE=false

RUN ./gradlew clean bootJar \
    -x test \
    --no-daemon \
    --stacktrace \
    --info


########## 2) Runtime Stage ##########
FROM eclipse-temurin:17-jre-jammy
WORKDIR /app

# Non-root 유저 생성
RUN groupadd -g 10001 app \
 && useradd -m -u 10001 -g 10001 -s /usr/sbin/nologin appuser \
 && mkdir -p /app/logs \
 && chown -R appuser:app /app

# Elastic APM Agent 다운로드
RUN apt-get update && apt-get install -y wget && \
    wget -O /app/elastic-apm-agent.jar \
    https://repo1.maven.org/maven2/co/elastic/apm/elastic-apm-agent/1.52.0/elastic-apm-agent-1.52.0.jar && \
    chown appuser:app /app/elastic-apm-agent.jar && \
    apt-get remove -y wget && \
    apt-get autoremove -y && \
    rm -rf /var/lib/apt/lists/*

# Spring Boot JAR 복사
COPY --from=builder --chown=appuser:app /app/build/libs/*.jar /app/app.jar

USER appuser
EXPOSE 8080

# APM 옵션
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 \
 -XX:InitialRAMPercentage=25 \
 -Dfile.encoding=UTF-8 \
 -javaagent:/app/elastic-apm-agent.jar \
 -Delastic.apm.disable_bootstrap_checks=true"

ENTRYPOINT ["java","-jar","/app/app.jar"]



# ########## 1) Build Stage #########

# FROM gradle:8.5-jdk17 AS builder
# WORKDIR /app

# # Gradle wrapper / 설정 먼저 복사 (Docker layer cache 최대화)
# COPY gradlew ./
# COPY gradle ./gradle
# COPY build.gradle* settings.gradle* gradle.properties* ./

# # 소스 복사
# COPY . .

# # gradlew 실행 권한
# RUN chmod +x gradlew

# # BuildKit 캐시(매우 추천): CI에서도 캐시-from/cache-to로 크게 빨라짐
# # bootJar 생성 (+ 테스트는 CI 파이프라인에서 별도 수행하는 걸 추천)
# RUN --mount=type=cache,target=/home/gradle/.gradle \
#     ./gradlew --no-daemon clean bootJar -x test


# ########## 2) Runtime Stage ##########
# FROM eclipse-temurin:17-jre-jammy
# WORKDIR /app

# # Non-root 고정 (UID/GID 고정은 쿠버네티스/보안정책에서 특히 유리)
# RUN groupadd -g 10001 app \
#  && useradd -m -u 10001 -g 10001 -s /usr/sbin/nologin appuser \
#  && mkdir -p /app/logs \
#  && chown -R appuser:app /app

# # Elastic APM Agent 다운로드
# RUN apt-get update && apt-get install -y wget && \
#     wget -O /app/elastic-apm-agent.jar \
#     https://repo1.maven.org/maven2/co/elastic/apm/elastic-apm-agent/1.52.0/elastic-apm-agent-1.52.0.jar && \
#     chown appuser:app /app/elastic-apm-agent.jar && \
#     apt-get remove -y wget && \
#     apt-get autoremove -y && \
#     rm -rf /var/lib/apt/lists/*

# COPY --from=builder --chown=appuser:app /app/build/libs/*.jar /app/app.jar

# USER appuser
# EXPOSE 8080

# # APM Agent를 JAVA_TOOL_OPTIONS에 추가
# ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:InitialRAMPercentage=25 -Dfile.encoding=UTF-8 -javaagent:/app/elastic-apm-agent.jar"

# ENTRYPOINT ["java","-jar","/app/app.jar"]