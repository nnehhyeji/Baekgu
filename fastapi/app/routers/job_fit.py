from fastapi import HTTPException, APIRouter, Depends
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
    try:
        result = evaluate_fit_score(db, request.report_id, request.job_posting_id)
        db.commit() # 호출부에서 커밋
        return result
    except Exception as e:
        db.rollback() # 실패 시 롤백
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/reason")
async def create_reason_api(request: RecommendationRequest, db: Session = Depends(get_db)):
    try:
        result = await create_ai_reason(db, request.report_id, request.job_posting_id)
        db.commit() # 호출부에서 커밋
        return result
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))