import os
from pydantic import BaseModel
from app.services.dart_crawl.DART_crawl import crawl_dart_business_section
from app.services.company_analysis.dart import run_dart_analysis
from app.services.company_analysis.perplexity import run_perplexity_analysis

BASE_DIR = os.getenv("BASE_DIR")
OUTPUT_DIR = os.path.join(BASE_DIR, "company_analysis")

os.makedirs(OUTPUT_DIR, exist_ok=True)

def run_company_analysis(company: str) -> dict:
    """
    기업 분석 오케스트레이터

    flow:
    1. DART 크롤링 실행
    2. DART 분석 실패 시 Perplexity 분석
    3. JSON 결과 반환
    """

    try:
        # 1️⃣ DART 공시 크롤링
        dart_data = crawl_dart_business_section(company)
        
        # ==============================
        # 2️⃣ 분석 분기
        # ==============================
        if dart_data:            
            summary = run_dart_analysis(dart_data["business_section"])

        else:
            # 3️⃣ DART 공시 없거나 실패 → Perplexity 분석
            summary = run_perplexity_analysis(company)

        # # ==============================
        # # 3️⃣ 테스트용으로 파일 저장
        # # ==============================
        # if summary:
        #     output_path = os.path.join(OUTPUT_DIR, f"{company}.json")
        #     import json
        #     with open(output_path, "w", encoding="utf-8") as f:
        #         json.dump(summary, f, ensure_ascii=False, indent=2)
        #     print(f"[TEST] {company} 분석 결과 저장: {output_path}")

        return summary


    except Exception as e:
        # 에러 발생 시 일관된 에러 형식 반환
        return {
            "errorCode": "ANALYSIS_FAILED",
            "message": str(e),
            "data": None
        }