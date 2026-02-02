from fastapi import APIRouter, BackgroundTasks
from pydantic import BaseModel
from typing import Optional
from dotenv import load_dotenv
from app.services.recommandation.orchestrator import handle_analysis_orchestration

# 사용자가 보낼 데이터 구조 정의
class RecommandRequest(BaseModel):
    user_id: int
    report_id: int
    owner_list: list 
    repo_list: list
    user_input_list: list
    position_list: list
    framework_list: list
    access_token: str
    portfolio_path: Optional[str] = None

router = APIRouter(
    prefix="/fastapi/v1/recommandation",
    tags=["Recommandation"]
)

@router.post("/")
async def start_analysis(request: RecommandRequest, background_tasks: BackgroundTasks):
    # 오케스트레이터 호출
    result = await handle_analysis_orchestration(
        user_id=request.user_id,
        report_id=request.report_id,
        owner_list=request.owner_list,
        repo_list=request.repo_list,
        user_input_list=request.user_input_list,
        position_list=request.position_list,
        framework_list=request.framework_list,
        access_token=request.access_token,
        background_tasks=background_tasks,
        portfolio_path=request.portfolio_path
    )
    return result