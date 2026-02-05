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
    """
    기존 자기소개서를 바탕으로 사용자의 피드백을 반영하여 수정본을 생성합니다.
    """
    try:
        # 요청 데이터 로그 출력 (디버깅용)
        print(f"👉 [Revise] 요청 데이터: {req}")

        result = await revise_coverletter(
            db=db,
            user_id=req.user_id,
            posting_id=req.posting_id,
            question_id=req.question_id,
            content=req.current_content,
            user_input_text=req.user_feedback,
            analysis_id=req.analysis_id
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
    except HTTPException as he:
        # 서비스 레이어에서 발생한 명시적 HTTP 예외 처리
        print(f"❌ [HTTPException 발생] 상태코드: {he.status_code}, 상세: {he.detail}")
        raise he
    except Exception as e:
        # 기타 예상치 못한 오류
        import traceback
        print(f"❌ [Unexpected Error] {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"자소서 수정 중 오류가 발생했습니다: {str(e)}"
        )