import os
import shutil
from typing import List, Optional
from pydantic import BaseModel, ValidationError
from fastapi import APIRouter, BackgroundTasks, UploadFile, File, Form, HTTPException
from loguru import logger
from app.services.recommandation.orchestrator import handle_analysis_orchestration

# Router 설정
router = APIRouter(
    prefix="/fastapi/v1/recommandation",
    tags=["Recommandation"]
)

# 임시 파일 저장 디렉토리
UPLOAD_DIR = os.getenv("PORTFOLIO_DIR", "/tmp/temp_uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

class AnalysisRequestPayload(BaseModel):
    user_id: int
    report_id: int
    access_token: str
    owner_list: List[str]
    repo_list: List[str]
    user_input_list: List[str]
    position_list: List[str]
    framework_list: List[str]

@router.post("/")
async def start_analysis(
    background_tasks: BackgroundTasks,    
    payload: str = Form(...),
    portfolio: Optional[UploadFile] = File(None)
):
    try:
        request_data = AnalysisRequestPayload.model_validate_json(payload)
    except ValidationError as e:
        raise HTTPException(status_code=422, detail=f"Payload JSON 형식 오류: {e}")    
        
    
    portfolio_path = None
    if portfolio:
        try:            
            safe_filename = f"{request_data.user_id}_{request_data.report_id}_{portfolio.filename}"
            file_location = os.path.join(UPLOAD_DIR, safe_filename)
            
            with open(file_location, "wb") as buffer:
                shutil.copyfileobj(portfolio.file, buffer)
            
            portfolio_path = file_location
        except Exception:
            logger.exception("파일 업로드 도중 오류 발생")
            raise HTTPException(status_code=500, detail="파일 업로드에 실패했습니다.")

    # 보안을 위해 access_token을 제외한 정보만 로깅
    logger.info(f"추천 분석 시작: user_id={request_data.user_id}, report_id={request_data.report_id}, repos_count={len(request_data.repo_list)}")
    
    try:
        result = await handle_analysis_orchestration(
            user_id=request_data.user_id,
            report_id=request_data.report_id,
            owner_list=request_data.owner_list,
            repo_list=request_data.repo_list,
            user_input_list=request_data.user_input_list,
            position_list=request_data.position_list,
            framework_list=request_data.framework_list,
            access_token=request_data.access_token,
            background_tasks=background_tasks,
            portfolio_path=portfolio_path
        )
        return result
    except Exception:
        logger.exception("추천 분석 오케스트레이션 중 예기치 않은 오류 발생")
        raise HTTPException(status_code=500, detail="분석 프로세스 도중 오류가 발생했습니다.")