import json
import time
import re
import os
from openai import AsyncOpenAI
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session, joinedload
from app.models import CoverLetterQuestion, JobPosting, SingleAnalysis, CoreFeature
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
    text = re.sub(r"^```[a-zA-Z]*\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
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
            }
            if temperature is not None:
                kwargs["temperature"] = temperature

            resp = await client.chat.completions.create(**kwargs)
            return strip_code_fences(resp.choices[0].message.content or "")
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

def count_chars(text: str) -> int:
    return len(text)

async def enforce_length_via_llm(text: str, limit_chars: int) -> str:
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

    shortened = await call_llm(prompt, temperature=0.2, max_output_tokens=800)
    print('자소서 글자 수 줄이기 진행')
    return shortened[:limit_chars] if count_chars(shortened) > limit_chars else shortened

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


    # 4. 프롬프트 구성 (원본 스크립트 로직 이식)
    prompt = f"""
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
""".strip()

    # 5. AI 호출 및 결과 파싱
    raw = await call_llm(prompt, temperature=0.2, max_output_tokens=1200)

    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        raise ValueError(f"AI가 올바른 JSON 형식을 반환하지 않았습니다: {raw}")

    content = parsed.get("content", "")
    # content = await enforce_length_via_llm(content, max_limit)

    return {
        "company": company_name,
        "question": question_text,
        "keywords": parsed.get("keywords", []),
        "content": content,
        "char_count": len(content),
        "max_limit": max_limit
    }