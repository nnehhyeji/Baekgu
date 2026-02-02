import json
import httpx
import os
from app.services.single_analysis.single_analysis_method import safe_json_loads
from app.database import SessionLocal
from app.models import SingleAnalysis

GMS_API_KEY = os.getenv("GMS_API_KEY")
GMS_GEMINI_BASE_URL = os.getenv("GMS_GEMINI_BASE_URL")

async def run_multi_repo_identity_analysis(
        owner_list: list, 
        repo_list: list,
        user_input_list: list, # 각 레포별 사용자 요청사항 리스트
    ) -> str:
    """
    DB 데이터와 각 레포별 사용자 요청사항을 결합하여 유저 정체성을 생성합니다.
    """
    db = SessionLocal()
    try:
        repo_data_summary = {}
        # zip을 사용하여 owner, repo, user_input을 한 번에 매칭
        for i, (owner, repo_name, u_input) in enumerate(zip(owner_list[:3], repo_list[:3], user_input_list[:3]), 1):
            ana = db.query(SingleAnalysis).filter(
                SingleAnalysis.owner == owner,
                SingleAnalysis.repo == repo_name
            ).first()

            if ana:
                repo_data_summary[f"repo{i}"] = {
                    "subject": ana.project_subject,
                    "frameworks": ana.frameworks,
                    "features": [f.feature_name for f in ana.features],
                    "user_focus_point": u_input  # 사용자가 강조하고 싶었던 분석 포인트 추가
                }
            else:
                repo_data_summary[f"repo{i}"] = "분석 데이터 없음"

        prompt = f"""
너는 개발자 역량 분석 AI다. 아래 제공되는 {len(repo_data_summary)}개 레포지토리의 분석 데이터와 
각 프로젝트에서 개발자가 강조하고자 하는 포인트('user_focus_point')를 종합하여
이 개발자의 전문성과 성향을 가장 잘 나타내는 'user_identity'를 작성하라.

[입력 데이터]
{json.dumps(repo_data_summary, ensure_ascii=False, indent=2)}

출력 스키마: {{"user_identity": ""}}
- 분석 리포트 말투로 2~3문장 서술.
- 기술명은 영어로, 설명은 한국어로 작성.
- 특히 'user_focus_point'에 적힌 개발자의 의도를 반영하여 정체성을 도출할 것.
"""

        # [Gemini API 호출 로직은 이전과 동일]
        async with httpx.AsyncClient() as client:
            headers = {"Content-Type": "application/json", "x-goog-api-key": GMS_API_KEY}
            payload = {"contents": [{"parts": [{"text": prompt}]}]}
            response = await client.post(GMS_GEMINI_BASE_URL, headers=headers, json=payload, timeout=90.0)
            response.raise_for_status()
            raw_result = response.json()["candidates"][0]["content"]["parts"][0]["text"].strip()

        result_dict = safe_json_loads(raw_result)
        return result_dict.get("user_identity", "역량 분석 결과가 생성되지 않았습니다.")

    finally:
        db.close()