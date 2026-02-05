from fastapi import APIRouter, Depends, HTTPException
from loguru import logger
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.database import SessionLocal
from app.services.job_fit.job_fit_service import evaluate_fit_score, create_ai_reason

router = APIRouter(
    prefix="/fastapi/v1",
    tags=["Jobfit"]
)

class RecommendationRequest(BaseModel):
    report_id: int
    job_posting_id: int

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# 1단계: 점수 계산 및 DB 저장 API
@router.post("/score")
def get_fit_score_api(request: RecommendationRequest, db: Session = Depends(get_db)):
    """
    User Report와 Job Posting 데이터를 비교하여 점수를 계산하고,
    recommendation_reasons 테이블에 점수(score)를 저장합니다.
    """
    try:
        logger.info(f"점수 계산 중: report_id={request.report_id}, posting_id={request.job_posting_id}")
        return evaluate_fit_score(db, request.report_id, request.job_posting_id)
    except Exception:
        logger.exception(f"점수 계산 중 오류가 발생: report_id={request.report_id}")
        raise HTTPException(status_code=500, detail="점수 계산 중 오류가 발생했습니다.")

# 2단계: AI 추천 사유 생성 API
@router.post("/reason")
async def create_reason_api(request: RecommendationRequest, db: Session = Depends(get_db)):
    """
    이미 계산된 점수 데이터를 기반으로 AI가 추천 사유를 작성하고,
    recommendation_reasons 테이블에 사유(reason)를 업데이트합니다.
    """
    try:
        logger.info(f"추천 사유 생성: report_id={request.report_id}, posting_id={request.job_posting_id}")
        return await create_ai_reason(db, request.report_id, request.job_posting_id)
    except Exception:
        logger.exception(f"추천 사유 생성 중 오류 발생: report_id={request.report_id}")
        raise HTTPException(status_code=500, detail="추천 사유 생성 중 오류가 발생했습니다.")