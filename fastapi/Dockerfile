FROM python:3.10-slim

WORKDIR /app

# 시스템 패키지
RUN apt-get update && apt-get install -y \
    poppler-utils \
    libgl1 \
    libglib2.0-0 \
    libgomp1 \
    libxrender1 \
    libxext6 \
    curl \
    && rm -rf /var/lib/apt/lists/*

# requirements 복사
COPY requirements.txt .

# pip 업그레이드 
RUN pip install --upgrade pip setuptools wheel

# 핵심 Python 의존성 설치
RUN pip install --no-cache-dir \
    protobuf==3.20.2 \
    paddlepaddle==2.6.2 \
    paddleocr==2.7.3 \
    google-cloud-vision==3.12.0 \
    -r requirements.txt

# Playwright
RUN playwright install --with-deps chromium

# 소스 코드 복사
COPY . .

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]