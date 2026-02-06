import json
import time
import re
import os
from openai import AsyncOpenAI
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session, joinedload
from loguru import logger
from app.models import CoverLetterQuestion, JobPosting, SingleAnalysis, CoreFeature, JobPostingOCR
from app.services.coverletter.ai_utills import to_compact_text

def get_client() -> AsyncOpenAI:
    api_key = os.getenv("GMS_API_KEY") or os.getenv("OPENAI_API_KEY")
    base_url = os.getenv("GMS_GPT_BASE_URL")
    if not api_key:
        raise RuntimeError("API KEY가 없습니다.")
    return AsyncOpenAI(api_key=api_key, base_url=base_url)

client = get_client()

def strip_code_fences(text: str) -> str:
    text = text.strip()
    text = re.sub(r"^```[a-zA-Z]*\n?", "", text, flags=re.MULTILINE)
    text = re.sub(r"\n?```$", "", text, flags=re.MULTILINE)
    return text.strip()


async def call_llm(
    prompt: str,
    model: str = "gpt-4.1",
    temperature: Optional[float] = 0.2,
    max_output_tokens: int = 1200,
    retries: int = 3
) -> str:
    last_err = None
    for i in range(retries):
        try:
            kwargs = {
                "model": model,
                "messages": [{"role": "user", "content": prompt}],
                "max_tokens": max_output_tokens,
                "response_format": {"type": "json_object"}
            }
            if temperature is not None:
                kwargs["temperature"] = temperature

            resp = await client.chat.completions.create(**kwargs)
            return strip_code_fences(resp.choices[0].message.content or "")
        except Exception as e:
            last_err = e
            msg = str(e)
            if "429" in msg or "timeout" in msg or "temporarily" in msg:
                await asyncio.sleep(1.5 * (2 ** i))
                continue
            if "temperature" in msg and "Unsupported" in msg:
                temperature = None
                continue
            raise
    raise RuntimeError(f"LLM 호출 실패: {last_err}")

def count_chars(text: str) -> int:
    return len(text)

QUESTION_TYPE_DEFINITIONS = {
    "지원동기형": {
        "description": "기업/직무를 선택한 이유에 관한 질문",
        "keywords": ["지원", "이유", "왜", "동기"],
        "strategy": """
## 작성 전략 (지원동기형)
- 기업의 구체적인 사업/서비스에 대한 이해 필수
- 자신의 경험/가치관과 기업이 추구하는 방향의 일치점 강조
- 오직 해당 기업만의 이유 (기업 분석 활용)
- 직무 관련 경험으로 적성 확인했음을 표현"""
    },
    "직무역량형": {
        "description": "보유한 기술/경험/역량에 관한 질문",
        "keywords": ["경험", "역량", "기술", "능력", "성과", "프로젝트", "스킬"],
        "strategy": """
## 작성 전략 (직무역량형)
- 기업 분석 보다는, 직무 상세와 유저 분석을 직접 매칭
- 단순 나열보다, 구체적인 경험/프로젝트 1개로 입증
- 단순 설명보다, “그래서 내가 무엇을 했는지”가 드러나게 작성
- 강조할 내용과 함께, 그 결과로 무엇이 달라졌는지를 함께 작성
- 해당 역량이 현 직무에서 어떻게 기여할지 연결"""
    },
    "문제해결형": {
        "description": "어려움 극복, 실패 극복, 갈등 해결 등 과정을 묻는 질문",
        "keywords": ["어려움", "극복", "실패", "문제", "해결", "도전", "갈등"],
        "strategy": """
## 작성 전략 (문제해결형)
- 상황 → 문제 → 노력 → 결과의 명확한 흐름
- 개인의 시행착오보다는 협력/학습 강조
- 결과가 중요하지만, 과정에서의 성장 강조
- 같은 유형의 문제를 현 직무에서 해결 가능함을 암시"""
    },
    "입사 후 포부형": {
        "description": "입사 후 목표, 계획, 비전에 관한 질문",
        "keywords": ["입사 후", "목표", "포부", "계획", "향후"],
        "strategy": """
## 작성 전략 (입사 후 포부형)
- 단기 목표(1-2년) → 중기 목표(3-5년) 순서
- 기업의 비전과 개인 목표의 연결
- 직무 관련 구체적인 성장 방향 제시
- 기업에 기여할 수 있는 형태로 목표 설정"""
    },
    "자유형": {
        "description": "자유롭게 기술하라는 열린 형식의 질문",
        "keywords": ["자유", "기술", "추가", "그 외"],
        "strategy": """
## 작성 전략 (자유형)
- 직무에 가장 강한 경쟁력인 경험/역량부터 시작
- 기업 분석과의 연결이 명확해야 함
- 자신만의 고유한 강점 또는 차별점 부각
- 구체성과 임팩트 중심으로 구성"""
    },
    "기타": {
        "description": "위에 해당하지 않는 기타 질문",
        "keywords": [],
        "strategy": """
## 작성 전략 (기타)
- 질문의 핵심 의도를 파악하는 것이 중요
- 일반론 지양, 자신의 구체적
 경험으로만 답변"""
    }
}

async def classify_question_type(question: str) -> tuple[str, dict]:
    """
    질문을 분석하여 6가지 유형 중 하나로 분류
    Returns: (classified_type, type_info)
    """
    type_list = "\n".join([
        f"- {t}: {d['description']}"
        for t, d in QUESTION_TYPE_DEFINITIONS.items()
    ])

    prompt = f"""
너는 자기소개서 질문 분류 AI다.

아래 질문을 분석해서 다음 6가지 유형 중 정확히 1개만 선택해라.

{type_list}

규칙:
- 정확히 1개 유형만 선택 (위 목록에서만 선택)
- 유형명만 출력 (다른 설명 없음)
- JSON 형식으로 {{"type": "유형명"}} 형태로만 출력

[질문]
{question}
""".strip()

    raw = await call_llm(prompt, temperature=0.1, max_output_tokens=100)
    try:
        parsed = json.loads(raw)
        classified_type = parsed.get("type", "기타")
    except:
        classified_type = "기타"

    # 올바른 유형인지 확인
    if classified_type not in QUESTION_TYPE_DEFINITIONS:
        classified_type = "기타"

    return classified_type, QUESTION_TYPE_DEFINITIONS[classified_type]

def build_coverletter_prompt(
    company_name: str,
    question_text: str,
    max_limit: int,
    company_ctx: str,
    user_ctx: str,
    job_role: Any,
    job_info_ctx: str,    
    question_type: str = None,
    type_strategy: str = None,
) -> str:        
    strategy_section = ""
    if question_type and type_strategy:
        strategy_section = f"""
---

## 질문 유형 분석
유형: {question_type}

{type_strategy}
"""

    return f"""
너는 '자소서 초안 + 키워드 추출 AI'다.

목표:                                          
- 제공된 [기업 분석], [유저 분석], [직무], [직무 상세], [작성 전략]을 근거로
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
  "company": "{company_name}",
  "question": "{question_text}",
  "keywords": ["키워드1", "키워드2"],
  "content": "자소서 본문..."
}}

---

## content 작성 규칙
- 한국어
- 공백 포함 {max_limit}자 이내로 작성하되, 반드시 최소 {max_limit-100}자 이상 작성하라.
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
!!!!!!!!!!!!추가됨!!!!!!!!!!!!!!!!!!
[작성 전략]
{strategy_section}

[회사명]
{company_name}

[문항]
{question_text}

[기업 분석]
{company_ctx}

[유저 분석]
{user_ctx}

[직무]
{job_role}

[직무 상세]
{job_info_ctx}
""".strip()

async def generate_single_coverletter(
    db: Session, 
    user_id: int, 
    posting_id: int, 
    question_id: int,
    analysis_id: int
) -> Dict[str, Any]:
    """특정 문항 ID를 기반으로 자소서 초안을 생성합니다."""

    # 1. 자소서 문항 조회 (변경된 테이블 사용)
    # 이미지의 'cover_letter_questions' 테이블에서 id로 조회
    question_entry = db.query(CoverLetterQuestion).filter(
        CoverLetterQuestion.id == question_id
    ).first()
    
    if not question_entry:
        raise ValueError(f"ID {question_id}에 해당하는 자소서 문항을 찾을 수 없습니다.")

    # 2. 공고 정보 조회 
    # 문항 테이블이 공고와 직접 연결되어 있지 않을 수 있으므로, 인자로 받은 posting_id 활용
    posting = db.query(JobPosting).filter(JobPosting.id == posting_id).first()

    if not posting:
        raise ValueError(f"ID {posting_id}에 해당하는 공고 정보를 찾을 수 없습니다.")    
    
    # 3. SingleAnalysis(분석 리포트) 조회 (features까지 함께 로드)    
    analysis_result = db.query(SingleAnalysis).options(
        joinedload(SingleAnalysis.features) 
    ).filter(
        SingleAnalysis.id == analysis_id,
        SingleAnalysis.user_id == user_id 
    ).first()
    
    if not analysis_result:
        raise ValueError(f"ID {analysis_id}에 해당하는 분석 리포트를 찾을 수 없거나 권한이 없습니다.")    

    # 3. 데이터 정리
    company_name = posting.company_name
    job_role = posting.job_role
    question_text = question_entry.question_text
    question_type, type_info = await classify_question_type(question_text)
    max_limit = question_entry.max_chars if question_entry.max_chars and question_entry.max_chars > 0 else 1000
    c_analysis = posting.company_analysis if posting.company_analysis else "정보 없음"
    c_trend = posting.recent_trend if posting.recent_trend else "정보 없음"
    company_ctx = to_compact_text((
        f"- 기업 분석 요약: {c_analysis}\n"
        f"- 최근 업계 트렌드: {c_trend}"
    ), max_chars=8000)    

    frameworks_str = ", ".join(analysis_result.frameworks) if isinstance(analysis_result.frameworks, list) else str(analysis_result.frameworks)
    features_text_list = []
    for idx, feature in enumerate(analysis_result.features, 1):
        f_text = (
            f"{idx}. 기능명: {feature.feature_name}\n"
            f"  - 설명: {feature.feature_description}\n"
            f"  - 구현 방식: {feature.implementation_method}\n"
            f"  - 직무적 가치(어필 포인트): {feature.job_value}"
        )
        features_text_list.append(f_text)    
    features_context = "\n".join(features_text_list)
    user_ctx = to_compact_text((f"""
1. 프로젝트 개요
- 주제: {analysis_result.project_subject}
- 주요 언어/기술: {analysis_result.language}, {frameworks_str}
- 레포지토리: {analysis_result.repo}
2. 개발 스타일 및 역량
- 협업 스타일: {analysis_result.collaboration_style}
- 개선 제안 및 성찰: {analysis_result.improvement_suggestions}
3. 핵심 기능 상세 구현 내용
{features_context}
    """.strip()),max_chars=9000)
    
    ocr_result = db.query(JobPostingOCR).filter(
        JobPostingOCR.job_posting_id == posting_id
    ).first()

    # job_info가 존재하면 compact_text로 변환, 없으면 빈 값 처리
    if ocr_result and ocr_result.job_info:
        # 리스트 형태의 job_info를 사람이 읽기 좋은 텍스트나 JSON 문자열로 압축
        job_info_ctx = to_compact_text(ocr_result.job_info, max_chars=2000)
    else:
        job_info_ctx = "상세 직무 정보 없음"

    # 4. 프롬프트 구성 (원본 스크립트 로직 이식)
    prompt = build_coverletter_prompt(
        company_name, 
        question_text, 
        max_limit,
        company_ctx, 
        user_ctx,
        job_role,
        job_info_ctx,
        question_type=question_type,
        type_strategy=type_info.get("strategy", "")
    )

    # 5. AI 호출 및 결과 파싱
    raw = await call_llm(prompt, temperature=0.2, max_output_tokens=max_limit+200)

    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        raise ValueError(f"AI가 올바른 JSON 형식을 반환하지 않았습니다: {raw}")

    content = parsed.get("content", "")    

    return {
        "company": company_name,
        "question": question_text,
        "keywords": parsed.get("keywords", []),
        "content": content,
        "char_count": len(content),
        "max_limit": max_limit
    }