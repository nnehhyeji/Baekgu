from fastapi import HTTPException
from loguru import logger
from sqlalchemy.orm import Session
from app.models import CustomUserReport, JobPostingOCR, RecommendationReason
from app.services.job_fit.job_fit_score import calculate_score
from app.services.job_fit.job_fit_reason import generate_reason_async

def evaluate_fit_score(db: Session, report_id: int, job_posting_id: int):
    """
    [1단계] 규칙 기반 점수 계산 및 DB 저장
    """
    # 1. 데이터 조회 (User Report & Job Posting)
    report = db.query(CustomUserReport).filter(CustomUserReport.id == report_id).first()
    ocr = db.query(JobPostingOCR).filter(JobPostingOCR.job_posting_id == job_posting_id).first()
    


    # 2. 점수 계산 로직 분기 (OCR 데이터 유무에 따라)
    if ocr:
        # OCR 데이터가 있으면 정상 계산
        calc_result = calculate_score(
            user_skills=report.core_skills or [],
            user_exp=report.project_experience_summary or [],
            job_info=ocr.job_info or []
        )
        final_score_int = int(round(calc_result["score"]))
        matched_skills = calc_result["matched"]
        missing_skills = calc_result["missing"]
    else:
        # ⚠️ OCR 데이터가 없으면 0점 처리 (에러 발생 X)
        logger.warning(f"⚠️ [Scoring] 공고(ID: {job_posting_id})의 OCR 데이터가 없습니다. 점수를 0점으로 처리합니다.")
        final_score_int = 0
        matched_skills = []
        missing_skills = []

    # 4. DB 저장 (Upsert: 있으면 업데이트, 없으면 생성)
    existing_record = db.query(RecommendationReason).filter(
        RecommendationReason.user_id == report.user_id,
        RecommendationReason.posting_id == job_posting_id
    ).first()

    if existing_record:
        # 데이터가 있으면 값만 갱신 (인덱스 및 PK 유지)
        existing_record.score = final_score_int
        existing_record.custom_user_report_id = report_id
        # 점수가 변했으므로 기존 AI 사유는 일단 초기화 (필요에 따라 유지 가능)
        existing_record.recommendation_reason = None 
        logger.info(f"🔄 [Scoring] 기존 기록 업데이트: {final_score_int}점")
    else:
        # 데이터가 없으면 새로 생성
        new_record = RecommendationReason(
            user_id=report.user_id,
            posting_id=job_posting_id,
            score=final_score_int,
            recommendation_reason=None,
            custom_user_report_id=report_id
        )
        db.add(new_record)
        logger.info(f"💾 [Scoring] 신규 기록 생성: {final_score_int}점")
    db.commit()
    
    # 5. 클라이언트 반환용 데이터
    return {
        "report_id": report_id,
        "job_posting_id": job_posting_id,
        "fit_score": final_score_int,
        "matched_skills": matched_skills,
        "missing_skills": missing_skills
    }

# ---------------------------------------------------------
# [2단계] AI 사유 생성 함수
# ---------------------------------------------------------
async def create_ai_reason(db: Session, report_id: int, job_posting_id: int):
    # 1. 기 저장된 점수 기록 확인
    report = db.query(CustomUserReport).filter(CustomUserReport.id == report_id).first()
    ocr = db.query(JobPostingOCR).filter(JobPostingOCR.job_posting_id == job_posting_id).first()

    # user_id와 posting_id로 조회
    record = db.query(RecommendationReason).filter(
        RecommendationReason.user_id == report.user_id,
        RecommendationReason.posting_id == job_posting_id
    ).first()

    if not record:
        raise HTTPException(status_code=400, detail="점수 계산이 먼저 수행되어야 합니다.")
    
    # 60점 미만은 생성하지않음
    if record.score < 45: 
        return {"reason": "적합도가 낮아 추천 사유를 생성하지 않습니다."}

    # 2. AI 생성 함수 호출 
    ai_result = await generate_reason_async(
        job_role=ocr.job_role,
        job_info=ocr.job_info or [],
        user_exp=report.project_experience_summary or [],
        user_skills=report.core_skills or [])
    
    reason_text = ai_result.get("reason", "")     

    # 3. DB 업데이트
    record.recommendation_reason = reason_text
    db.commit()
    
    return {"reason": reason_text}