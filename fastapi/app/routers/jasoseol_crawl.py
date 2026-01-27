from fastapi import APIRouter, BackgroundTasks
from pydantic import BaseModel
from typing import Optional
from app.services.jasoseol_crawl.jasosel_crawl import run_recruit_crawl
from dotenv import load_dotenv
import os

load_dotenv()

router = APIRouter(
    prefix="/fastapi/v1/recruit",
    tags=["Recruit"]
)

class RecruitRequest(BaseModel):
    page_limit: Optional[int] = 999999
    output_dir: Optional[str] = os.getenv("BASE_DIR", "./output")
 

@router.post("/crawl")
async def crawl_recruit(background_tasks: BackgroundTasks, request: RecruitRequest = None):
    """
    Playwright 기반 채용 공고 크롤링
    BackgroundTasks를 이용해 비동기로 수행
    """
    output_dir = os.getenv("BASE_DIR", "./output")
    background_tasks.add_task(run_recruit_crawl, output_dir)
    return {
        "message": f"채용 공고 크롤링을 백그라운드에서 시작했습니다.",
        "status": "started"
    }