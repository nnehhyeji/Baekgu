import json
from sqlalchemy.orm import Session
from app.models import PostingQuestion, CustomUserReport
from app.services.coverletter.ai_utills import call_llm

async def revise_coverletter(
    db: Session, 
    user_id: int, 
    posting_id: int, 
    question_id: int, 
    content: str, 
    user_input_text: str
):
    # 1. 데이터 조회 및 검증 (해당 공고의 문항이 맞는지 확인)
    q = db.query(PostingQuestion).filter(
        PostingQuestion.id == question_id,
        PostingQuestion.posting_id == posting_id
    ).first()
    
    if not q:
        raise ValueError(f"공고 ID {posting_id}에 해당 문항 ID {question_id}가 존재하지 않습니다.")

    u = db.query(CustomUserReport).filter(
        CustomUserReport.user_id == user_id
    ).order_by(CustomUserReport.created_at.desc()).first()

    # 2. 프롬프트 구성 (기업 정보 포함)
    prompt = f"""
너는 자소서 수정 전문 AI다. 사용자의 요청을 반영하여 기존 내용을 더 세련되게 수정하라.
반드시 JSON으로 응답하라: {{ "content": "" }}

[수정 요청]: {user_input_text}
[기존 내용]: {content}
[기업 분석 데이터]: {q.job_posting.company_analysis}
[글자수 제한]: {q.max_chars or 1000}자 이내
""".strip()

    # 3. LLM 호출
    raw_res = await call_llm(prompt)
    parsed = json.loads(raw_res)
    
    return {
        "status": "success",
        "content": parsed.get("content", ""),
        "char_count": len(parsed.get("content", ""))
    }