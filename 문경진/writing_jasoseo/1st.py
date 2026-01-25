"""
자소서 초안 생성기 (회사 분석 + 레포/포폴 분석 기반)

입력:
- company (회사명)
- question (문항)
- total_count (글자수 제한: 예 700)
- OWNER_REPO_single_analysis.json (유저 레포/포폴 분석 결과)
- company_analysis.json (기업 분석 결과)

출력:
- 초안 텍스트(글자수 제한 내)
- 옵션: 결과를 파일로 저장

주의:
- OpenAI(GMS) 환경변수 필요
  - GMS_API_KEY (또는 OPENAI_API_KEY)
  - GMS_GPT_BASE_URL (GMS 게이트웨이 URL)
"""

import os
import json
import time
import re
from typing import Any, Dict, Optional, Tuple
from dotenv import load_dotenv
from openai import OpenAI

# =========================
# 0) 사용자 입력 (여기만 바꿔도 됨)
# =========================
company = "한국평가데이터"
question = "1. 우리 회사에 지원한 동기를 기술하여 주십시오."
total_count = 700

USER_ANALYSIS_PATH = r"C:\Users\SSAFY\Desktop\S14P11B111\문경진\backend_single_analysis\HTTP501_idk_single_analysis.json"
COMPANY_ANALYSIS_PATH = r"C:\Users\SSAFY\Desktop\S14P11B111\문경진\company_analysis\한국평가데이터.json"

OUTPUT_DIR = r"C:\Users\SSAFY\Desktop\S14P11B111\문경진\writing_jasoseo"
OUTPUT_FILENAME = f"{company}_coverletter_q1_draft.txt"

MODEL_NAME = "gpt-4o-mini"  # 추천: gpt-4o-mini (정형/안정/속도)


# =========================
# 1) 환경변수/클라이언트
# =========================
load_dotenv()

def get_client() -> OpenAI:
    api_key = os.getenv("GMS_API_KEY") or os.getenv("OPENAI_API_KEY")
    base_url = os.getenv("GMS_GPT_BASE_URL")  # 없으면 OpenAI 기본 엔드포인트 사용
    if not api_key:
        raise RuntimeError("API KEY가 없습니다. GMS_API_KEY 또는 OPENAI_API_KEY를 설정하세요.")
    return OpenAI(api_key=api_key, base_url=base_url)

client = get_client()


# =========================
# 2) 유틸
# =========================
def read_json(path: str) -> Dict[str, Any]:
    if not os.path.exists(path):
        raise FileNotFoundError(f"파일이 없습니다: {path}")
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)

def to_compact_text(obj: Any, max_chars: int = 9000) -> str:
    """
    JSON을 LLM 컨텍스트로 넣기 좋은 텍스트로 압축.
    - 너무 길면 잘라서 크레딧 절약
    """
    s = json.dumps(obj, ensure_ascii=False)
    if len(s) > max_chars:
        return s[:max_chars] + "...(TRUNCATED)"
    return s

def count_korean_chars(s: str) -> int:
    """
    사용자가 total_count=700처럼 '글자 수'를 말하는 경우가 많아서
    여기서는 단순히 Python len() 기준(문자 수)로 제한.
    """
    return len(s)

def strip_code_fences(text: str) -> str:
    text = text.strip()
    text = re.sub(r"^```[a-zA-Z]*\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    return text.strip()

def call_llm(prompt: str, model: str = MODEL_NAME, temperature: Optional[float] = 0.2,
             max_output_tokens: int = 900, retries: int = 3) -> str:
    """
    Responses API 호출 래퍼.
    - 일부 모델(gpt-5-nano 등)은 temperature 미지원 → 자동 제외
    - 429/5xx 재시도
    """
    last_err = None
    for i in range(retries):
        try:
            kwargs = {
                "model": model,
                "input": prompt,
                "max_output_tokens": max_output_tokens,
            }
            # temperature 지원 여부가 모델마다 다를 수 있어, 넣어보고 400이면 빼는 방식도 가능하지만
            # 여기서는 'nano' 계열만 미지원으로 처리(필요 시 확장)
            if temperature is not None and "gpt-5" not in model:
                kwargs["temperature"] = temperature

            resp = client.responses.create(**kwargs)
            return strip_code_fences(resp.output_text or "")
        except Exception as e:
            last_err = e
            msg = str(e)
            # rate limit / 일시적 오류 백오프
            if "429" in msg or "Rate limit" in msg or "temporarily" in msg or "timeout" in msg:
                time.sleep(1.5 * (2 ** i))
                continue
            # temperature 미지원 400이면 temperature 없이 1회 재시도
            if "Unsupported parameter" in msg and "temperature" in msg:
                temperature = None
                time.sleep(0.5)
                continue
            raise
    raise RuntimeError(f"LLM 호출 실패: {last_err}")

def enforce_length_via_llm(text: str, limit_chars: int, model: str = MODEL_NAME) -> str:
    """
    초안이 글자 수를 넘으면, LLM에게 '의미 유지하며 제한 내로 축약'을 시킨다.
    """
    if count_korean_chars(text) <= limit_chars:
        return text

    prompt = f"""
너는 자소서 문장 다듬기 AI다.
아래 초안을 의미(지원동기/근거/연결/다짐)를 유지한 채로 {limit_chars}자 이내로 줄여라.

규칙:
- 문항에 대한 답변 흐름은 유지(지원 동기 → 근거(경험/역량) → 회사 연결 → 기여/성장)
- 구체성은 유지하되 군더더기 제거
- 결과는 한국어 문장만 출력(설명/마크다운/목록 기호 금지)
- 반드시 {limit_chars}자 이내

[초안]
{text}
""".strip()

    shortened = call_llm(prompt, model=model, temperature=0.2, max_output_tokens=700)
    # 그래도 넘으면 마지막 안전장치로 컷(가능하면 LLM로 줄이는 게 베스트)
    if count_korean_chars(shortened) > limit_chars:
        shortened = shortened[:limit_chars]
    return shortened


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
너는 '자소서 초안 작성 AI'다.

목표:
- 아래 [기업 분석]과 [유저 분석] 정보를 근거로,
- 문항에 대한 자소서 답변 초안을 한국어로 작성하라.
- 글자 수는 공백 포함 {total_count}자 이내를 목표로 하되, 최대한 꽉 채워라(넘지 말 것).

중요 규칙:
- 허위/추측/과장 금지. 제공된 정보에서 확인 가능한 근거만 사용.
- 회사에 대한 일반론(“귀사는 훌륭해서”) 금지. 기업 분석 내용과 연결해서 말할 것.
- 유저 경험은 '성과/역할/문제-해결-결과'로 1~2개만 선택해 연결.
- 문항은 지원동기이므로: '왜 이 회사/직무인지'가 핵심이 되게.
- 결과는 '자소서 본문'만 출력(제목/설명/목록/JSON/마크다운 금지).

[회사명]
{company}

[문항]
{question}

[기업 분석]
{company_ctx}

[유저 분석]
{user_ctx}
""".strip()


# =========================
# 4) 메인 실행
# =========================
def generate_coverletter_draft(
    company: str,
    question: str,
    total_count: int,
    user_analysis_path: str,
    company_analysis_path: str,
    model: str = MODEL_NAME,
) -> str:
    company_analysis = read_json(company_analysis_path)
    user_analysis = read_json(user_analysis_path)

    prompt = build_coverletter_prompt(
        company=company,
        question=question,
        total_count=total_count,
        company_analysis=company_analysis,
        user_analysis=user_analysis,
    )

    draft = call_llm(prompt, model=model, temperature=0.2, max_output_tokens=1100)

    # 글자수 초과 시 2차 축약
    draft = enforce_length_via_llm(draft, limit_chars=total_count, model=model)

    # 혹시 너무 짧으면(예: 400자 미만) 한 번 더 '내용 보강' 요청 (선택)
    if count_korean_chars(draft) < int(total_count * 0.65):
        expand_prompt = f"""
너는 자소서 초안 작성 AI다.
아래 초안을 의미는 유지하면서 근거와 연결을 조금 더 보강하여 {total_count}자 이내로 확장하라.

규칙:
- 과장/추측 금지, 제공된 분석 내 근거 중심
- 문장은 자연스럽게
- 결과는 본문만 출력
- 반드시 {total_count}자 이내

[초안]
{draft}
""".strip()
        expanded = call_llm(expand_prompt, model=model, temperature=0.2, max_output_tokens=1100)
        expanded = enforce_length_via_llm(expanded, limit_chars=total_count, model=model)
        # 확장이 오히려 품질 나쁘면 원본 유지할 수도 있지만, 여기선 길이/내용 기준으로 선택
        if count_korean_chars(expanded) >= count_korean_chars(draft):
            draft = expanded

    return draft

def save_text(path_dir: str, filename: str, text: str) -> str:
    os.makedirs(path_dir, exist_ok=True)
    out_path = os.path.join(path_dir, filename)
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(text)
    return out_path


if __name__ == "__main__":
    draft = generate_coverletter_draft(
        company=company,
        question=question,
        total_count=total_count,
        user_analysis_path=USER_ANALYSIS_PATH,
        company_analysis_path=COMPANY_ANALYSIS_PATH,
        model=MODEL_NAME
    )

    print(draft)
    print(f"\n[글자수] {count_korean_chars(draft)} / {total_count}")

    saved_path = save_text(OUTPUT_DIR, OUTPUT_FILENAME, draft)
    print(f"[저장 완료] {saved_path}")
