from fastapi import APIRouter, BackgroundTasks
from loguru import logger
from app.services.single_analysis.single_analysis import run_github_single_analysis
from pydantic import BaseModel

# 사용자가 보낼 데이터 구조 정의
class AnalysisRequest(BaseModel):
    owner: str
    repo: str
    user_input: str
    access_token: str
    user_id: int        
    position: str      
    framework: str = None 
    

router = APIRouter(
    prefix="/fastapi/v1/singleanalysis",
    tags=["Singleanalysis"]
)

@router.post("/")
def analyze_single(
    request: AnalysisRequest,
    background_tasks: BackgroundTasks
):
    logger.info(f"단일 분석 작업 추가: user_id={request.user_id}, repo={request.owner}/{request.repo}")
    background_tasks.add_task(
        run_github_single_analysis,
        request.owner,
        request.repo,
        request.user_input,
        request.user_id,
        request.position,
        request.access_token,
        request.framework
    )

    return {
        "status": "accepted",
        "message": f"{request.owner}/{request.repo} 분석이 백그라운드에서 시작되었습니다."
    }