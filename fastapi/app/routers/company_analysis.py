from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.company_analysis.orchestrator import run_company_analysis

router = APIRouter(
    prefix="/fastapi/v1/analysis",
    tags=["Analysis"]
)
class AnalysisRequest(BaseModel): company: str

@router.get("/")
def analyze(company: str):
    try:
        result = run_company_analysis(company)
        return {
            "message": "기업 분석 성공",
            "data": result
        }
    except Exception as e:
        # 실패 시 errorCode 포함
        return {
            "errorCode": "ANALYSIS_FAILED",
            "message": f"분석 실패: {str(e)}",
            "data": None
        }