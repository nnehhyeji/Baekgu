from fastapi import APIRouter, BackgroundTasks
from loguru import logger
from pydantic import BaseModel
from app.services.github.github_clone import run_github_analysis

router = APIRouter(
    prefix="/fastapi/v1/github",
    tags=["Github"]
)

class RepoRequest(BaseModel):
    owner: str
    repo: str
    access_token: str


@router.post("/clone")
async def clone_repo(request: RepoRequest, background_tasks: BackgroundTasks):
    """
    GitHub 레포 클론 + 커밋 수집
    background_tasks를 이용해 비동기로 수행 가능
    """
    logger.info(f"깃허브 클론 작업 시작: {request.owner}/{request.repo}")
    background_tasks.add_task(
        run_github_analysis,
        owner=request.owner,
        repo=request.repo,
        access_token=request.access_token,
        base_dir=None  
    )
    return {
        "message": f"{request.owner}/{request.repo} 레포 클론 및 커밋 수집을 백그라운드에서 시작했습니다.",
        "status": "started"
    }