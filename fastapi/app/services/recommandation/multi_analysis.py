import os
import json
import httpx
from app.services.single_analysis.single_analysis_method import safe_json_loads

GMS_BASE_URL = os.getenv("GMS_GEMINI_BASE_URL")
GMS_API_KEY = os.getenv("GMS_API_KEY")

async def multi_analysis(user_id: str, repo_data: dict, portfolio_data: str = "(제공되지 않음)"):
    """
    내부용: 여러 레포의 데이터를 종합하여 채용 관점의 역량 데이터(JSON) 추출
    """
    
    # 프롬프트 구성: 각 레포 데이터에 포함된 user_intent(사용자 요청)를 AI가 인지하도록 설계
    prompt = f"""
너는 여러 프로젝트 분석 결과를 종합하여 지원자의 역량을 채용 시장 관점으로 변환하는 역량 분석 전문가 AI다.
제공된 각 프로젝트 데이터와 개발자의 분석 의도를 파악하여 종합 역량 리포트를 작성하라.
반드시 JSON 형식만 출력하며, 마크다운 코드 블록(```json)은 제외하라.

[입력 데이터]
- 프로젝트 데이터 (각 레포별 주제, 기술스택, 사용자 강조사항 포함):
{json.dumps(repo_data, ensure_ascii=False, indent=2)}

- 추가 포트폴리오 정보: {portfolio_data}

출력 스키마 및 가이드:
{{
  "target_roles": "추천 직무 (예: Backend Engineer, ML Ops 등)",
  "core_skills": ["핵심 기술 스택 리스트"],
  "project_experience_summary": ["각 프로젝트에서 도출된 핵심 성과 요약"],
  "strength_keywords": ["이 개발자만의 차별화된 강점 키워드"],
  "collaboration_skills": ["커밋 스타일 및 프로젝트 구조에서 보이는 협업 역량 요약"]
}}
"""
    async with httpx.AsyncClient() as client:
        headers = {
            "Content-Type": "application/json", 
            "x-goog-api-key": GMS_API_KEY
        }
        payload = {"contents": [{"parts": [{"text": prompt}]}]}
        
        # 90초 타임아웃 (복수 레포 분석은 시간이 걸릴 수 있음)
        response = await client.post(GMS_BASE_URL, headers=headers, json=payload, timeout=90.0)
        response.raise_for_status()
        
        raw_text = response.json()["candidates"][0]["content"]["parts"][0]["text"].strip()
        
    # JSON 파싱 (safe_json_loads를 통해 불필요한 텍스트 제거 및 파싱)
    result = safe_json_loads(raw_text)
    
    # 오케스트레이터가 DB에 바로 넣을 수 있도록 '딕셔너리 객체' 자체를 리턴
    return result