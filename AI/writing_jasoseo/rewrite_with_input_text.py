import os
import json
import time
import re
from typing import Any, Dict, Optional
from dotenv import load_dotenv
from openai import OpenAI

# =========================
# 0) 사용자 입력
# =========================
company = "AIA생명"
question = "자유양식 입니다."
job_role = "DX (데이터 분석·AI·리서치)"
total_count = 800

content = """
AIA생명이 최근 (무)AIA 원스톱 종합건강보험을 출시하며 3대질병, 치매, 간병 등 시니어 특화 보장과 바이탈리티 헬스웰니스 프로그램을 강화하는 등, 디지털 혁신과 인슈어테크에 집중하는 점에 주목했습니다. 저는 Spring Framework와 Spring Security를 기반으로 한 회원 인증 및 관리 시스템을 직접 설계·구현한 경험이 있습니다. 사용자 인증과 세션 관리를 통해 민감한 정보 보호와 접근 제어를 효과적으로 수행하였으며, 이는 보험 서비스에서 필수적인 보안 역량과 직결됩니다. 또한 RESTful API를 설계하여 알림 관리, 문제 검색, 그룹 초대 등 다양한 기능을 제공하며, 사용자 맞춤형 정보 제공과 데이터 처리 효율성을 높였습니다. 이러한 경험은 AIA생명이 추진하는 디지털 보험 상품과 고객 중심 서비스, 그리고 다이렉트 채널의 사용자 경험 개선에 기여할 수 있습니다. 더불어, Spring 기반 코드 제출 및 AI 평가 시스템을 개발하여, 데이터 분석과 AI 기술을 실무에 적용한 경험도 보유하고 있습니다. 이는 바이탈리티 프로그램 등 AIA생명의 헬스웰니스 서비스에 AI 기반 데이터 분석 및 맞춤형 리서치 역량을 더할 수 있는 강점입니다. 실제 프로젝트에서 예외 처리, 입력값 검증, 쿼리 성능 개선 등 품질 향상을 위한 개선도 주도적으로 수행하였고, 다인 협업 환경에서 명확한 커밋 메시지와 코드 관리로 팀 생산성을 높였습니다. 이러한 경험을 바탕으로 AIA생명의 DX(데이터 분석·AI·리서치) 직무에서 디지털 혁신과 고객 중심 보험 서비스 고도화에 기여하겠습니다.
"""

user_input_text = "내 RESTful API 구현 경험을 살려서 작성해줘"

USER_ANALYSIS_PATH = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\single_analysis\output\final_summaries\team-algogo_algogo_server_single_analysis.json"
COMPANY_ANALYSIS_PATH = rf"C:\Users\SSAFY\Desktop\S14P11B111\AI\company_analysis\output\{company}.json"

MODEL_NAME = "gpt-4.1"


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

def to_compact_text(obj: Any, max_chars: int = 8000) -> str:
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
- 군더더기 제거
- 문장 흐름 유지
- 한국어만 출력
- 반드시 {limit_chars}자 이내, {limit_chars-100}자 이상

[초안]
{text}
""".strip()

    shortened = call_llm(prompt, temperature=0.2, max_output_tokens=800)
    return shortened[:limit_chars] if count_chars(shortened) > limit_chars else shortened


# =========================
# 3) 프롬프트 구성
# =========================
def build_revision_prompt(
    company: str,
    question: str,
    job_role: str,
    total_count: int,
    company_analysis: dict,
    user_analysis: dict,
    content: str,
    user_input_text: str,
) -> str:

    company_ctx = to_compact_text(company_analysis, max_chars=7000)
    user_ctx = to_compact_text(user_analysis, max_chars=8000)

    return f"""
너는 **자기소개서 수정 전문 AI**다.

목표:
- 사용자가 제공한 [기존 자기소개서]를 기반으로
- [추가 수정 요청]을 최우선으로 반영하여
- 기업과 직무에 더 적합한 자기소개서로 수정하라.

⚠️ 주의:
- 새로 작성하지 말고 반드시 "수정"하라.
- 기존 문장의 장점은 유지하고 부족한 부분만 보완하라.
- 유저 분석 / 기업 분석에서 근거 없는 내용은 추가하지 마라.

---

## 출력 형식 (중요)
반드시 JSON 형식으로만 출력하라.

{{
  "company": "{company}",
  "question": "{question}",
  "content": "수정된 자기소개서 본문"
}}

---

## content 수정 규칙
- 한국어
- 공백 포함 {total_count}자 이내
- 최소 {total_count - 100}자 이상
- 기존 문단 구조 최대한 유지

---

## 추가 수정 요청 (가장 중요)
{user_input_text}

---

[기존 자기소개서]
{content}

---

[기업 분석]
{company_ctx}

---

[유저 분석]
{user_ctx}
""".strip()


# =========================
# 4) 메인 로직
# =========================
def revise_coverletter(
    company: str,
    question: str,
    job_role: str,
    total_count: int,
    content: str,
    user_input_text: str,
    user_analysis_path: str,
    company_analysis_path: str,
) -> Dict[str, Any]:

    company_analysis = read_json(company_analysis_path)
    user_analysis = read_json(user_analysis_path)

    prompt = build_revision_prompt(
        company=company,
        question=question,
        job_role=job_role,
        total_count=total_count,
        company_analysis=company_analysis,
        user_analysis=user_analysis,
        content=content,
        user_input_text=user_input_text,
    )

    raw = call_llm(prompt, temperature=0.2, max_output_tokens=1200)

    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        raise ValueError(f"LLM 출력이 JSON이 아닙니다:\n{raw}")

    revised_content = parsed.get("content", "")
    revised_content = enforce_length_via_llm(revised_content, total_count)

    return {
        "company": company,
        "question": question,
        "content": revised_content
    }


# =========================
# 5) 실행
# =========================
if __name__ == "__main__":
    result = revise_coverletter(
        company=company,
        question=question,
        job_role=job_role,
        total_count=total_count,
        content=content,
        user_input_text=user_input_text,
        user_analysis_path=USER_ANALYSIS_PATH,
        company_analysis_path=COMPANY_ANALYSIS_PATH,
    )

    print(result["content"])
    print(f"\n[글자수] {count_chars(result['content'])} / {total_count}")

'''
AIA생명이 최근 (무)AIA 원스톱 종합건강보험을 출시하며 3대질병, 치매, 간병 등 
시니어 특화 보장과 바이 탈리티 헬스웰니스 프로그램을 강화하는 등, 디지털 혁신과 
인슈어테크에 집중하는 점에 주목했습니다. 저는 Spring Framework와 Spring Security를 기반으로 
한 회원 인증 및 관리 시스템을 직접 설계·구현한 경험이 있습니다. 특히 RESTful API를 활용하여 회원 인증, 
알림 관리, 문제 검색, 그룹 초대 등 다양한 기능을 효 율적으로 제공하였으며, GET, POST 등 HTTP 메서드에 
맞는 엔드포인트 설계와 입력값 검증, 예외 처리 로직 을 통해 API의 신뢰성과 보안성을 높였습니다. 
알림 목록 조회, 읽지 않은 알림 수 반환, 키워드 기반 문제 검색 등 사용자 맞춤형 정보 제공을 RESTful 
방식으로 구현하여 데이터 처리 효율성을 크게 향상시켰습니다. 또한 API 문서화를 통해 협업자와의 소통을 
원활히 하였고, 쿼리 성능 개선과 세션 관리, 민감 정보 보호  등 보험 서비스에 필수적인 품질 향상에도 
주도적으로 기여했습니다. Spring 기반 코드 제출 및 AI 평가 시 스템 개발 경험을 바탕으로, AIA생명의 
헬스웰니스 서비스에 AI 기반 데이터 분석 및 맞춤형 리서치 역량을 등 보험 서비스에 필수적인 품질 향상에도 
주도적으로 기여했습니다. Spring 기반 코드 제출 및 AI 평가 시 스템 개발 경험을 바탕으로, AIA생명의 
헬스웰니스 서비스에 AI 기반 데이터 분석 및 맞춤형 리서치 역량을 더할 수 있습니다. 다인 협업 환경에서 
명확한 커밋 메시지와 코드 관리로 팀 생산성을 높인 경험까지 더해, AIA생명의 DX(데이터 분석·AI·리서치) 
직무에서 디지털 혁신과 고객 중심 보험 서비스 고도화에 기여하겠습니다.

[글자수] 752 / 800
'''