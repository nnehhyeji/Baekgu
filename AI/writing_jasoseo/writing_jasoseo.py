"""
자소서 초안 + 키워드 생성기
(기업 분석 + 레포/포폴 분석 기반)

출력(JSON):
- company
- question
- keywords
- content
"""

import os
import json
import time
import re
from typing import Any, Dict, Optional
from dotenv import load_dotenv
from openai import OpenAI

# =========================
# 0) 사용자 입력 (여기만 수정)
# =========================
company = "AIA생명"
question = "자유양식 입니다."
job_role = "DX (데이터 분석·AI·리서치)"
total_count = 0
total_count = 1000 if total_count == 0 else total_count # 글자 수 제한 없을때 1000자로 임의지정

USER_ANALYSIS_PATH = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\single_analysis\team-algogo_algogo_server_single_analysis.json"
COMPANY_ANALYSIS_PATH = rf"C:\Users\SSAFY\Desktop\S14P11B111\AI\company_analysis\{company}.json"

OUTPUT_DIR = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\writing_jasoseo"
OUTPUT_FILENAME = f"{company}_question_keyword.json"

MODEL_NAME = "gpt-4.1" # 한번 생성할 때 크레딧 84

# =========================
# 1) 환경변수 / 클라이언트
# =========================
load_dotenv()

def get_client() -> OpenAI:
    api_key = os.getenv("GMS_API_KEY") or os.getenv("OPENAI_API_KEY")
    base_url = os.getenv("GMS_GPT_BASE_URL")
    if not api_key:
        raise RuntimeError("API KEY가 없습니다.")
    return OpenAI(api_key=api_key, base_url=base_url)

client = get_client()

# =========================
# 2) 유틸 함수
# =========================
def read_json(path: str) -> Dict[str, Any]:
    if not os.path.exists(path):
        raise FileNotFoundError(f"파일이 없습니다: {path}")
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)

def to_compact_text(obj: Any, max_chars: int = 9000) -> str:
    s = json.dumps(obj, ensure_ascii=False)
    return s if len(s) <= max_chars else s[:max_chars] + "...(TRUNCATED)"

def count_chars(text: str) -> int:
    return len(text)

def strip_code_fences(text: str) -> str:
    text = text.strip()
    text = re.sub(r"^```[a-zA-Z]*\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    return text.strip()

def call_llm(
    prompt: str,
    model: str = MODEL_NAME,
    temperature: Optional[float] = 0.2,
    max_output_tokens: int = 1200,
    retries: int = 3
) -> str:
    last_err = None
    for i in range(retries):
        try:
            kwargs = {
                "model": model,
                "input": prompt,
                "max_output_tokens": max_output_tokens,
            }
            if temperature is not None and "gpt-5" not in model:
                kwargs["temperature"] = temperature

            resp = client.responses.create(**kwargs)
            return strip_code_fences(resp.output_text or "")
        except Exception as e:
            last_err = e
            msg = str(e)
            if "429" in msg or "timeout" in msg or "temporarily" in msg:
                time.sleep(1.5 * (2 ** i))
                continue
            if "temperature" in msg and "Unsupported" in msg:
                temperature = None
                continue
            raise
    raise RuntimeError(f"LLM 호출 실패: {last_err}")


def enforce_length_via_llm(text: str, limit_chars: int) -> str:
    if count_chars(text) <= limit_chars:
        return text

    prompt = f"""
너는 자소서 문장 다듬기 AI다.
아래 초안을 의미를 유지한 채로 {limit_chars}자 이내로 줄여라.

규칙:
- 글자 수를 줄이되, 문장 흐름이 끊기지 않고 내용이 잘리지 않게 마무리
- 군더더기 제거
- 한국어 문장만 출력
- 반드시 {limit_chars}자 이내, {limit_chars-100}자 이상

[초안]
{text}
""".strip()

    shortened = call_llm(prompt, temperature=0.2, max_output_tokens=800)
    print('자소서 글자 수 줄이기 진행')
    return shortened[:limit_chars] if count_chars(shortened) > limit_chars else shortened

# =========================
# 3) 프롬프트 구성
# =========================
def build_coverletter_prompt(
    company: str,
    question: str,
    total_count: int,
    company_analysis: Dict[str, Any],
    user_analysis: Dict[str, Any],
) -> str:
    company_ctx = to_compact_text(company_analysis, max_chars=8000)
    user_ctx = to_compact_text(user_analysis, max_chars=9000)

    return f"""
너는 '자소서 초안 + 키워드 추출 AI'다.

목표:
- 제공된 [기업 분석], [유저 분석], [직무]를 근거로
- 문항에 대한 자소서 답변 초안과 이 문항에서 강점으로 활용하기 좋은 핵심 키워드를 함께 도출하라.

---

## 출력 형식 (중요)
반드시 JSON 형식으로만 출력하라.
아래 4개의 키만 포함해야 한다.

- company: 문자열
- question: 문자열
- keywords: 문자열 배열
- content: 문자열

예시:
{{
  "company": "{company}",
  "question": "{question}",
  "keywords": ["키워드1", "키워드2"],
  "content": "자소서 본문..."
}}

---

## content 작성 규칙
- 한국어
- 공백 포함 {total_count}자 이내로 작성하되, 반드시 최소 {total_count-100}자 이상 작성하라.
- 기업 일반론 금지 → 기업 분석과 직접 연결
- 경험은 1~2개만 사용
- 본문만 출력

---

## keywords 작성 규칙
- 2~4개
- 이 문항에서 어필 가능한 키워드
- 추상적 성격 키워드 금지
- 유저 분석에서 근거가 확인되는 것만 사용

---

[회사명]
{company}

[문항]
{question}

[기업 분석]
{company_ctx}

[유저 분석]
{user_ctx}

[직무]
{job_role}
""".strip()

# =========================
# 4) 메인 로직
# =========================
def generate_coverletter(
    company: str,
    question: str,
    total_count: int,
    user_analysis_path: str,
    company_analysis_path: str,
) -> Dict[str, Any]:

    company_analysis = read_json(company_analysis_path)
    user_analysis = read_json(user_analysis_path)

    prompt = build_coverletter_prompt(
        company, question, total_count,
        company_analysis, user_analysis
    )

    raw = call_llm(prompt, temperature=0.2, max_output_tokens=1200)

    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        raise ValueError(f"LLM 출력이 JSON이 아닙니다:\n{raw}")

    content = parsed.get("content", "")
    content = enforce_length_via_llm(content, total_count)

    return {
        "company": company,
        "question": question,
        "keywords": parsed.get("keywords", []),
        "content": content
    }

def save_json(dir_path: str, filename: str, data: Dict[str, Any]) -> str:
    os.makedirs(dir_path, exist_ok=True)
    out_path = os.path.join(dir_path, filename)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    return out_path

# =========================
# 5) 실행
# =========================
if __name__ == "__main__":
    result = generate_coverletter(
        company=company,
        question=question,
        total_count=total_count,
        user_analysis_path=USER_ANALYSIS_PATH,
        company_analysis_path=COMPANY_ANALYSIS_PATH,
    )

    print(result["content"])
    print(f"\n[글자수] {count_chars(result['content'])} / {total_count}")
    print(f"[키워드] {result['keywords']}")

    saved_path = save_json(OUTPUT_DIR, OUTPUT_FILENAME, result)
    print(f"[저장 완료] {saved_path}")
