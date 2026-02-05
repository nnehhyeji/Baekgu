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

    try:
        # Upsert 로직 시작
        existing_record = db.query(RecommendationReason).filter(
            RecommendationReason.user_id == report.user_id,
            RecommendationReason.posting_id == job_posting_id
        ).first()

        if existing_record:
            # 기존 데이터가 있으면 필드 값만 업데이트
            existing_record.score = final_score_int
            existing_record.custom_user_report_id = report_id
            existing_record.recommendation_reason = None 
            print(f"🔄 [Scoring] 세션 업데이트 준비: {final_score_int}점")
        else:
            # 데이터가 없으면 신규 객체 생성 후 add
            new_record = RecommendationReason(
                user_id=report.user_id,
                posting_id=job_posting_id,
                score=final_score_int,
                recommendation_reason=None,
                custom_user_report_id=report_id
            )
            db.add(new_record)
            print(f"💾 [Scoring] 세션 신규 추가 준비: {final_score_int}점")
            
        # ⚠️ 중요: 여기서 db.commit()을 호출하지 않습니다. 
        # 상위(Router)에서 트랜잭션을 일괄 처리하도록 내버려 둡니다.
        
    except Exception as e:
        # DB 세션 작업 중 예기치 못한 에러 발생 시 로그 출력 및 예외 전파
        print(f"❌ [Scoring] DB 세션 작업 중 오류 발생: {str(e)}")
        raise e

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
    
    # 45점 미만은 생성하지않음
    if record.score < 45: 
        return {"reason": "적합도가 낮아 추천 사유를 생성하지 않습니다."}

    # 2. AI 생성 함수 호출 
    try:
        ai_result = await generate_reason_async(
            job_role=ocr.job_role,
            job_info=ocr.job_info or [],
            user_exp=report.project_experience_summary or [],
            user_skills=report.core_skills or []
        )
        reason_text = ai_result.get("reason", "")
    except Exception as e:
        print(f"❌ [Reasoning] AI 생성 API 호출 중 오류: {str(e)}")
        # API 실패 시 트랜잭션 전체를 깨뜨릴지, 빈 값으로 둘지는 정책에 따라 결정
        # 여기서는 에러를 던져서 호출부에서 롤백하도록 처리합니다.
        raise HTTPException(status_code=500, detail="AI 사유 생성 중 오류가 발생했습니다.")

    # 5. DB 세션 업데이트 (Commit은 하지 않음)
    try:
        record.recommendation_reason = reason_text
        print(f"📝 [Reasoning] 사유 업데이트 준비 완료 (User: {report.user_id})")

    except Exception as e:
        print(f"❌ [Reasoning] DB 업데이트 중 오류: {str(e)}")
        raise e
    
    return {"reason": reason_text}