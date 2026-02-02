FROM python:3.10-slim

WORKDIR /app

# 시스템 패키지 설치
RUN apt-get update && apt-get install -y \
    poppler-utils \
    libgl1 \
    libglib2.0-0 \
    libgomp1 \
    libxrender1 \
    libxext6 \
    curl \
    && rm -rf /var/lib/apt/lists/*

# 패키지 설치를 위해 requirements.txt 복사
COPY requirements.txt .

# Python 의존성 설치
# --no-cache-dir를 사용하여 이미지 용량을 줄입니다.
RUN pip install --no-cache-dir protobuf==3.20.2 && \
    pip install --no-cache-dir -r requirements.txt && \
    pip install --no-cache-dir paddlepaddle==2.6.2 paddleocr google-cloud-vision==3.12.0

# Playwright 설치 (백구 프로젝트 뉴스 요약 등에 쓰인다면 필수)
RUN playwright install --with-deps chromium

# 소스 코드 복사 (이 시점에 app 폴더 등이 포함됩니다)
COPY . .

# [추가 제안] 로그 출력이 버퍼링 없이 즉시 나오도록 설정
ENV PYTHONUNBUFFERED=1

EXPOSE 8000

# 기본 실행 명령
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
