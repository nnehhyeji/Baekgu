from fastapi import APIRouter, BackgroundTasks
from loguru import logger
from pydantic import BaseModel
from typing import Optional, List
from app.services.jasoseol_crawl.jasosel_crawl import run_recruit_crawl
from app.services.jasoseol_crawl.recruit_ocr import process_ocr_analysis

router = APIRouter(
    prefix="/fastapi/v1/recruit",
    tags=["Recruit"]
)

class OCRRequest(BaseModel):
    image_path: str
    company_name: str
    job_roles: List[str]

@router.post("/crawl")
async def crawl_recruit(background_tasks: BackgroundTasks):
    """
    Playwright 기반 채용 공고 크롤링
    BackgroundTasks를 이용해 비동기로 수행
    """
    logger.info("채용 공고 크롤링을 백그라운드에서 시작")
    background_tasks.add_task(run_recruit_crawl)
    return {
        "message": f"채용 공고 크롤링을 백그라운드에서 시작했습니다.",
        "status": "started"
    }

@router.post("/ocr")
async def ocr_test(request: OCRRequest):
    try:
        logger.info(f"ocr 분석 시작: {request.company_name}")
        result = await process_ocr_analysis(request.image_path, request.company_name, request.job_roles)
        return {
            "결과": result
        }
    except Exception:
        logger.exception(f"ocr 분석 중 오류 발생: {request.company_name}")
        return {
            "errorCode": "OCR_FAILED",
            "message": "이미지 분석 중 오류가 발생했습니다."
        }