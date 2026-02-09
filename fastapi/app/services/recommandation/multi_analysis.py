import os
import json
import httpx
from app.services.single_analysis.single_analysis_method import safe_json_loads

GMS_BASE_URL = os.getenv("GMS_GEMINI_BASE_URL")
GMS_API_KEY = os.getenv("GMS_API_KEY")

async def multi_analysis(user_id: str, repo_data: dict, position_list: list, portfolio_data: str = "(제공되지 않음)"):
    """
    내부용: 여러 레포의 데이터를 종합하여 채용 관점의 역량 데이터(JSON) 추출
    """
    
    # Prepare data for prompt injection
    def format_repo_data(data):
        if not data:
            return "(제공되지 않음)"
        return json.dumps(data, ensure_ascii=False, indent=2)

    repo1_analysis_text = format_repo_data(repo_data.get("repo1"))
    repo2_analysis_text = format_repo_data(repo_data.get("repo2"))
    repo3_analysis_text = format_repo_data(repo_data.get("repo3"))
    portfolio_text = portfolio_data

    # 각 레포지토리의 포지션 정보 (제공되지 않은 경우 "N/A")
    repo1_pos = position_list[0] if len(position_list) > 0 else "N/A"
    repo2_pos = position_list[1] if len(position_list) > 1 else "N/A"
    repo3_pos = position_list[2] if len(position_list) > 2 else "N/A"

    # 프롬프트 구성: 각 레포 데이터에 포함된 user_intent(사용자 요청)를 AI가 인지하도록 설계
    prompt = f"""
너는 여러 프로젝트 분석 결과와 포트폴리오 정보를 종합하여,
지원자의 역량을 채용 시장 관점에서 표준화된 형태로 변환하는 AI다.

이 단계의 목적은
추천이나 평가가 아니라,
채용 공고와 비교 가능한 "역량 표현"을 생성하는 것이다.

---

## 중요 규칙 (반드시 준수)

- 제공된 입력 데이터 외의 정보는 절대 사용하지 마라.
- 개인적인 서사, 감정적 표현, 회사명, 프로젝트명 언급 금지.
- 출력은 반드시 JSON 형식만 허용한다.
- 설명 문장, 마크다운, 코드 블록을 절대 포함하지 마라.

---

## target_roles 규칙
- target_roles는 반드시 아래 값 중 하나다.
  - "Backend"
  - "Frontend"
  - "AI"

---

## 출력 스키마

{{
  "target_roles": "",
  "core_skills": [string],
  "project_experience_summary": [string],
  "strength_keywords": [string],
  "collaboration_skills": [string]
}}

---

## 입력

[repo1 분석 결과 (Position: {repo1_pos})]
{repo1_analysis_text}

[repo2 분석 결과 (Position: {repo2_pos})]
{repo2_analysis_text}

[repo3 분석 결과 (Position: {repo3_pos})]
{repo3_analysis_text}

[포트폴리오 구조화 요약]
{portfolio_text}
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