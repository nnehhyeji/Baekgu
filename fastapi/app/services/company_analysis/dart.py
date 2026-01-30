import os
import json
import re
from openai import AsyncOpenAI
from dotenv import load_dotenv

load_dotenv()

# ==============================
# GPT 설정
# ==============================
client = AsyncOpenAI(
    api_key=os.getenv("GMS_API_KEY"),
    base_url=os.getenv("GMS_GPT_BASE_URL")
)

MODEL_NAME = "gpt-4o-mini"


# ==============================
# JSON 안전 파싱
# ==============================
def safe_json_loads(raw_text: str) -> dict:
    if not raw_text or not isinstance(raw_text, str):
        raise ValueError("Empty or invalid raw_text")

    text = raw_text.strip()

    # ```json ``` 제거
    text = re.sub(r"^```json\s*", "", text, flags=re.IGNORECASE)
    text = re.sub(r"^```\s*", "", text)
    text = re.sub(r"\s*```$", "", text)

    # JSON 부분만 추출
    start = text.find("{")
    end = text.rfind("}")

    if start == -1 or end == -1 or start >= end:
        raise ValueError("No valid JSON object found")

    json_str = text[start:end + 1]

    return json.loads(json_str)


# ==============================
# DART txt → 요약
# ==============================
async def summarize_dart_txt(dart_text: str) -> dict | None:
    if not dart_text or not isinstance(dart_text, str):
        return None

    prompt = f"""
너는 기업 공시(DART) 요약 및 분석 AI다.

요약 기준:
- 사업의 핵심 내용과 수익 구조 중심
- 최근 사업 방향 또는 변화 위주
- 일반 지원자도 이해 가능한 표현
- 자소서 '지원 동기'에 참고 가능한 관점 포함
- 불필요한 표, 세부 수치, 법적 문구 생략
- 한국어
- 요약 결과만 출력

출력 형식 JSON (반드시 그대로):
{{
  "company_summary": "",
  "recent_trend": ""
}}

[공시 원문]
{dart_text}
""".strip()

    response = await client.responses.create(
        model=MODEL_NAME,
        input=prompt
    )

    return safe_json_loads(response.output_text)


# ==============================
# 외부 인터페이스 
# ==============================
async def run_dart_analysis(dart_text: str) -> dict | None:
    """
    DART 공시 txt → 기업 분석 JSON 생성
    return: 생성된 json 파일 경로
    """

    summary = await summarize_dart_txt(dart_text)

    if not summary:
        return None

    return summary
