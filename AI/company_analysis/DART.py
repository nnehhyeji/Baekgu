import os
from openai import OpenAI
from dotenv import load_dotenv
import argparse

load_dotenv()

# GPT client 
client = OpenAI(
    api_key=os.getenv("GMS_API_KEY"),
    base_url=os.getenv("GMS_GPT_BASE_URL")
)
model_name = 'gpt-4o-mini'

parser = argparse.ArgumentParser()
parser.add_argument("--company", required=True) # company_analysis에서 회사명 입력받음
args = parser.parse_args()

company = args.company

DART_OUTPUT_DIR = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\DART_crawl"

import json
import re

def safe_json_loads(raw_text: str):
    """
    LLM 출력에서 JSON만 안전하게 추출하여 파싱한다.
    - ```json ``` 코드펜스 제거
    - 앞뒤 불필요한 텍스트 제거
    - JSON 파싱 실패 시 예외 발생
    """

    if not raw_text or not isinstance(raw_text, str):
        raise ValueError("Empty or invalid raw_text")

    text = raw_text.strip()

    # 1️⃣ ```json / ``` 코드펜스 제거
    text = re.sub(r"^```json\s*", "", text, flags=re.IGNORECASE)
    text = re.sub(r"^```\s*", "", text)
    text = re.sub(r"\s*```$", "", text)

    # 2️⃣ JSON 객체 부분만 추출 (첫 { ~ 마지막 })
    start = text.find("{")
    end = text.rfind("}")

    if start == -1 or end == -1 or start >= end:
        raise ValueError("No valid JSON object found")

    json_str = text[start:end + 1]

    # 3️⃣ JSON 파싱
    try:
        return json.loads(json_str)
    except json.JSONDecodeError as e:
        # 디버깅을 위해 원문 일부 포함
        raise ValueError(f"JSON parsing failed: {e}\nRaw JSON:\n{json_str}")

def summarize_dart_txt(company: str) -> str | None:
    """
    DART 공시 txt가 있으면 요약 문자열 반환
    없으면 None 반환
    """

    file_path = os.path.join(DART_OUTPUT_DIR, f"{company}_DART.txt")

    # 1️⃣ DART 리포트 없으면 None
    if not os.path.exists(file_path):
        return None

    # 2️⃣ 파일 읽기
    with open(file_path, "r", encoding="utf-8") as f:
        dart_text = f.read().strip()

    if not dart_text:
        return None

    # 3️⃣ 요약 프롬프트 (극도로 보수)
    prompt = f"""
너는 기업 공시(DART) 요약 및 분석 AI다.

요약 기준:
- 사업의 핵심 내용과 수익 구조 중심
- 최근 사업 방향 또는 변화가 드러나는 부분 중심
- 채용 공고와 함께 보여줄 수 있도록 일반 지원자도 이해 가능한 표현
- 자소서 작성 시 '지원 동기'에 참고할 수 있는 관점 포함
- 표, 세부 수치, 법적 문구는 요약 목적에 필요하지 않으면 생략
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

    # 4️⃣ GPT 호출
    response = client.responses.create(
        model=model_name,
        input=prompt
    )
    raw_text = response.output_text
    return safe_json_loads(raw_text)

result = summarize_dart_txt(company)

OUTPUT_DIR = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\company_analysis"

file_path = os.path.join(OUTPUT_DIR, f"{company}.json")

with open(file_path, "w", encoding="utf-8") as f:
    json.dump(result, f, ensure_ascii=False, indent=2)