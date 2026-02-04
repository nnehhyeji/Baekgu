import json
import os
import re
import asyncio
from fastapi import HTTPException
from openai import AsyncOpenAI
from sqlalchemy.orm import Session, joinedload
from app.models import JobPosting, SingleAnalysis, CoverLetterQuestion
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

def count_chars(text: str) -> int:
    return len(text)
               
# 글자수 보정
async def enforce_length_via_llm(text: str, limit_chars: int) -> str:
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

    shortened = await call_llm(prompt, temperature=0.2, max_output_tokens=800)
    return shortened[:limit_chars] if count_chars(shortened) > limit_chars else shortened

async def call_llm(
    prompt: str,    
    temperature: float,
    max_output_tokens: int = 1200,
    retries: int = 3
) -> str:
    last_err = None
    for i in range(retries):
        try:
            model = "gpt-4.1"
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
            if "429" in msg or "timeout" in msg or "500" in msg or "503" in msg:
                # ✅ [중요] 비동기 sleep 사용
                await asyncio.sleep(1.5 * (2 ** i)) 
                continue
            break
            
    raise RuntimeError(f"LLM 호출 실패: {last_err}")
# 프롬프트 설정
def build_revision_prompt(
    company: str,
    question: str,
    job_role: str,
    total_count: int,
    company_ctx: dict,
    user_ctx: dict,
    content: str,
    user_input_text: str,
) -> str:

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
[직무]
{job_role}
""".strip()

# 자소서 수정 함수
async def revise_coverletter(
    db: Session, 
    user_id: int, 
    posting_id: int, 
    question_id: int, 
    content: str, 
    user_input_text: str,
    analysis_id: int
):

    # 1. 자소서 문항 조회 (CoverLetterQuestion 테이블 사용)
    question_entry = db.query(CoverLetterQuestion).filter(
        CoverLetterQuestion.id == question_id
    ).first()
    
    if not question_entry:
        # posting_id 검증 대신 question_id 자체 유효성 검사
        raise ValueError(f"문항 ID {question_id}에 해당하는 자소서 문항을 찾을 수 없습니다.")

    # 2. 공고 정보 조회 (JobPosting 테이블 직접 조회)
    posting = db.query(JobPosting).filter(JobPosting.id == posting_id).first()
    
    if not posting:
        raise HTTPException(status_code=404, detail=f"공고 ID {posting_id}를 찾을 수 없습니다.")

    # 3. SingleAnalysis(분석 리포트) 조회 (features까지 함께 로드)    
    analysis_result = db.query(SingleAnalysis).options(
        joinedload(SingleAnalysis.features)  # CoreFeature 데이터를 미리 로딩
    ).filter(
        SingleAnalysis.id == analysis_id,
        SingleAnalysis.user_id == user_id 
    ).first()
    
    if not analysis_result:
        raise HTTPException(status_code=403, detail=f"분석 리포트({analysis_id})가 없거나 접근 권한이 없습니다.")
    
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
    # 2. 프롬프트 구성
    prompt = build_revision_prompt(
        company=company_name,
        question=question_text,
        job_role=job_role,
        total_count=max_limit,
        company_ctx=company_ctx,
        user_ctx=user_ctx,
        content=content,
        user_input_text=user_input_text,
    ) 

    # 3. LLM 호출
    raw = await call_llm(prompt, temperature=0.2, max_output_tokens=1200)
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        raise ValueError(f"LLM 출력이 JSON이 아닙니다:\n{raw}")
    
    revised_content = parsed.get("content", "")
    # revised_content = await enforce_length_via_llm(revised_content, max_limit)    

    return {        
        "company": company_name,
        "question": question_text,
        "content": revised_content,
        "char_count": len(revised_content),
        "max_limit": max_limit
    }