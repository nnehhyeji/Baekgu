from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.services.coverletter.first_write import generate_single_coverletter
from app.services.coverletter.revise import revise_coverletter
from app.database import get_db

router = APIRouter(
    prefix="/fastapi/v1/coverletter",
    tags=["Coverletter"]
)

# --- 요청 스키마 ---
class CoverletterGenerateRequest(BaseModel):
    user_id: int
    posting_id: int
    question_id: int
    analysis_id: int

# --- API 엔드포인트 ---
@router.post("/first", status_code=status.HTTP_200_OK)
async def handle_generate_coverletter(
    request: CoverletterGenerateRequest, 
    db: Session = Depends(get_db)
):
    """
    특정 공고의 특정 문항에 대한 자소서 초안을 생성합니다.
    """
    try:
        # 서비스 함수 호출
        print(f"👉 요청 데이터: {request}")

        result = await generate_single_coverletter(
            db=db,
            user_id=request.user_id,
            posting_id=request.posting_id,
            question_id=request.question_id,
            analysis_id=request.analysis_id
        )
        return {
            "status": "success",
            "data": result
        }
        
    except ValueError as ve:
        # 데이터가 없거나 잘못된 경우 (400)
        print(f"❌ [ValueError 발생] 원인: {str(ve)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(ve)
        )
    except RuntimeError as re:
        # LLM 호출 실패 등 서버 내부 오류 (500)
        print(f"❌ [ValueError 발생] 원인: {str(re)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(re)
        )
    except Exception as e:
        # 기타 예상치 못한 오류
        print(f"❌ [ValueError 발생] 원인: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="자소서 생성 중 알 수 없는 오류가 발생했습니다."
        )

class CoverletterReviseRequest(BaseModel):
    user_id: int
    posting_id: int
    question_id: int
    current_content: str 
    user_feedback: str  
    analysis_id: int

@router.post("/revise")
async def handle_revise_coverletter(req: CoverletterReviseRequest, db: Session = Depends(get_db)):
    try:
        result = await revise_coverletter(
            db, req.user_id, req.posting_id, req.question_id, 
            req.current_content, req.user_feedback, req.analysis_id
        )
        return {"status": "success", "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))