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

# import os
# import json
# import httpx
# import re
# from app.services.single_analysis.single_analysis_method import safe_json_loads

# GMS_API_KEY = os.getenv("GMS_API_KEY")
# GMS_GEMINI_BASE_URL = os.getenv("GMS_GEMINI_BASE_URL")
# ANALYSIS_DIR = os.getenv("ANALYSIS_OUTPUT_DIR")
# IDENTITY_DIR = os.getenv("IDENTITY_OUTPUT_DIR")


# async def run_multi_repo_identity_analysis(
#         owner: str, 
#         repo_list: list,
#         user_input_list: list,
#     ) -> dict:
#     """
#     여러 레포 분석 결과를 취합하여 최종 유저 정체성을 분석하는 메인 함수
#     """
#     # 1. 파일 데이터 로드
#     repo_data = {}
#     for i, (repo_name,user_input) in enumerate(zip(repo_list[:3], user_input_list[:3]), 1):  # 최대 3개
#         file_path = os.path.join(ANALYSIS_DIR, f"{owner}_{repo_name}_analysis.json")

#         if os.path.exists(file_path):
#             with open(file_path, "r", encoding="utf-8") as f:
#                 # JSON을 읽어서 다시 문자열로 직렬화 (프롬프트 주입용)
#                 repo_data[f"repo{i}"] = json.dumps(json.load(f), ensure_ascii=False)
#         else:
#             repo_data[f"repo{i}"] = "(분석 데이터 없음)"

#     # 2. 프롬프트 생성 (헬퍼 함수 호출)
#     prompt = _build_identity_prompt(repo_data)

#     # 3. Gemini API 호출 (비동기)
#     async with httpx.AsyncClient() as client:
#         headers = {
#             "Content-Type": "application/json", 
#             "x-goog-api-key": GMS_API_KEY
#         }
#         payload = {"contents": [{"parts": [{"text": prompt}]}]}
        
#         response = await client.post(GMS_GEMINI_BASE_URL, headers=headers, json=payload, timeout=90.0)
#         response.raise_for_status()
        
#         raw_result = response.json()["candidates"][0]["content"]["parts"][0]["text"].strip()

#     # 4. JSON 파싱 및 저장 (헬퍼 함수 호출)
#     result = safe_json_loads(raw_result)
#     _save_identity_result(owner, result)
    
#     return result

# def _build_identity_prompt(data: dict) -> str:
#     """프롬프트를 조립하는 내부 함수"""
#     return f"""
# 너는 개발자 역량 분석 AI다. 아래 제공되는 다수 레포지토리의 분석 데이터를 종합하여
# 이 개발자의 'user_identity'를 JSON으로 작성하라.

# [입력 데이터]
# - repo1: {data.get('repo1')}
# - repo2: {data.get('repo2')}
# - repo3: {data.get('repo3')}

# 출력 스키마: {{"user_identity": ""}}
# (분석 리포트 말투로 2~3문장 서술, 기술명은 영어로 설명은 한국어로 작성할 것)
# """

# def _save_identity_result(owner: str, result: dict):
#     """결과를 파일로 저장하는 내부 함수"""
#     os.makedirs(IDENTITY_DIR, exist_ok=True)
#     path = os.path.join(IDENTITY_DIR, f"{owner}_identity.json")
#     with open(path, "w", encoding="utf-8") as f:
#         json.dump(result, f, ensure_ascii=False, indent=2)