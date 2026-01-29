import json
from typing import Dict, Any
from sqlalchemy.orm import Session
from app.models import PostingQuestion, CustomUserReport, JobPosting
from app.services.coverletter.ai_utills import call_llm

async def generate_single_coverletter(
    db: Session, 
    user_id: int, 
    posting_id: int, 
    question_id: int
) -> Dict[str, Any]:
    """특정 문항 ID를 기반으로 자소서 초안을 생성합니다."""

    # 1. DB 데이터 조회 (문항 -> 공고 순으로 참조)
    question_entry = db.query(PostingQuestion).filter(
        PostingQuestion.id == question_id,
        PostingQuestion.posting_id == posting_id
    ).first()
    
    if not question_entry:
        raise ValueError(f"ID {question_id}에 해당하는 문항이 해당 공고({posting_id})에 존재하지 않습니다.")

    # relationship("JobPosting")을 통해 공고 정보 접근
    posting = question_entry.job_posting
    
    # 2. 유저 최신 리포트 조회
    user_report = db.query(CustomUserReport).filter(
        CustomUserReport.user_id == user_id
    ).order_by(CustomUserReport.created_at.desc()).first()
    
    if not user_report:
        raise ValueError(f"유저 {user_id}의 분석 리포트가 없습니다. 먼저 레포지토리 분석을 진행해 주세요.")

    # 3. 데이터 정리
    company_name = posting.company_name
    job_role = posting.job_title
    question_text = question_entry.question_text
    max_limit = question_entry.max_chars if question_entry.max_chars and question_entry.max_chars > 0 else 1000

    # 4. 프롬프트 구성 (원본 스크립트 로직 이식)
    main_prompt = f"""
너는 '자소서 초안 + 키워드 추출 AI'다.
제공된 [기업 분석], [유저 분석], [직무]를 근거로 자소서 답변 초안과 핵심 키워드를 도출하라.

---
## 출력 형식 (반드시 JSON으로만 응답)
{{
  "company": "{company_name}",
  "question": "{question_text}",
  "keywords": ["핵심키워드1", "핵심키워드2"],
  "content": "자소서 본문 내용..."
}}

## content 작성 규칙
- 한국어로 작성
- 공백 포함 {max_limit}자 이내 (반드시 최소 {max(0, max_limit-100)}자 이상)
- 기업 일반론을 지양하고 [기업 분석]의 구체적 트렌드와 연결
- 유저 경험은 [유저 분석] 내 프로젝트 경험 중 1~2개만 구체적으로 활용

---
[지원 정보]
회사명: {company_name}
직무: {job_role}
문항: {question_text}

[기업 분석 및 트렌드]
{posting.company_analysis}
{posting.recent_trend}

[유저 역량 분석]
- 핵심 기술: {json.dumps(user_report.core_skills, ensure_ascii=False)}
- 프로젝트 요약: {json.dumps(user_report.project_experience_summary, ensure_ascii=False)}
- 유저 정체성: {user_report.user_identity}
""".strip()

    # 5. AI 호출 및 결과 파싱
    raw_res = await call_llm(main_prompt)
    try:
        parsed = json.loads(raw_res)
    except json.JSONDecodeError:
        raise ValueError(f"AI가 올바른 JSON 형식을 반환하지 않았습니다: {raw_res}")

    content = parsed.get("content", "")

    # 6. 글자 수 보정 로직 (enforce_length_via_llm)
    if len(content) > max_limit:
        print(f"📏 글자 수 초과({len(content)}자), 줄이기 진행...")
        shorten_prompt = f"아래 자소서의 의미를 유지하며 반드시 {max_limit}자 이내로 줄여라:\n\n{content}"
        content = await call_llm(shorten_prompt, max_tokens=max_limit + 200)

    return {
        "company": company_name,
        "question": question_text,
        "keywords": parsed.get("keywords", []),
        "content": content,
        "char_count": len(content),
        "max_limit": max_limit
    }

