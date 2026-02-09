from fastapi import APIRouter, HTTPException
from loguru import logger
from pydantic import BaseModel
from app.services.company_analysis.orchestrator import run_company_analysis

router = APIRouter(
    prefix="/fastapi/v1/analysis",
    tags=["Analysis"]
)
class AnalysisRequest(BaseModel): company: str

@router.get("/")
async def analyze(company: str):
    try:
        logger.info(f"기업 분석 시작: {company}")
        result = await run_company_analysis(company)
        return {
            "message": "기업 분석 성공",
            "data": result
        }
    except Exception:
        logger.exception(f"기업 분석 실패: {company}")
        return {
            "errorCode": "ANALYSIS_FAILED",
            "message": "기업 분석 중 오류가 발생했습니다.",
            "data": None
        }