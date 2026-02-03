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
        user_input_list: list,
        position_list: list, 
    ) -> str:
    """
    DB 데이터와 각 레포별 사용자 요청사항을 결합하여 유저 정체성을 생성합니다.
    """
    db = SessionLocal()
    try:
        repo_data_summary = {}
        # zip을 사용하여 owner, repo, user_input, position을 한 번에 매칭
        for i, (owner, repo_name, u_input, position) in enumerate(zip(owner_list[:3], repo_list[:3], user_input_list[:3], position_list[:3]), 1):
            ana = db.query(SingleAnalysis).filter(
                SingleAnalysis.owner == owner,
                SingleAnalysis.repo == repo_name
            ).first()

            if ana:
                repo_data_summary[f"repo{i}"] = {
                    "subject": ana.project_subject,
                    "frameworks": ana.frameworks,
                    "features": [f.feature_name for f in ana.features],
                    "user_focus_point": u_input,
                    "position": position
                }
            else:
                repo_data_summary[f"repo{i}"] = "분석 데이터 없음"

        prompt = f"""
너는 개발자 레포지토리 및 포트폴리오 분석 결과를 바탕으로,
해당 개발자의 기술적 역량과 개발 성향을
**채용 관점에서 분석 요약하는 AI**다.

아래에는 한 개발자에 대해 분석된 정보가 제공된다.

- 단일 혹은 복수의 GitHub 레포지토리 분석 결과
- (선택) 사용자가 제공한 포트폴리오 요약 정보

이 정보를 종합하여,
해당 개발자가 **어떤 역량을 가진 개발자인지**를
기술적·분석적으로 요약하라.

---

## 출력 요구사항 (매우 중요)

- 출력은 반드시 JSON 형식
- 아래 필드만 포함할 것

### user_identity
- 2~3문장 분량
- 단순 나열 ❌
- 분석 결과를 해석하여 서술할 것
- "잘한다", "우수하다" 같은 추상적 표현 ❌
- 사용 기술, 역할 범위, 문제 해결 방식이 드러나야 함
- 자기소개 말투 ❌ / 분석 리포트 말투 ⭕
- 특정 프레임워크가 사용되었다는 이유만으로 해당 개발자의 주력 직무를 단정하지 말 것

---

## 분석 시 반드시 반영할 관점

1. 주요 기술 스택 및 사용 맥락
2. 프로젝트에서 맡은 역할 범위 (프론트 / 백엔드)
3. 단순 구현인지, 구조·설계·분석까지 수행했는지
4. 실험, 개선, 자동화, 파이프라인 등 **사고 방식**
5. 채용 관점에서 드러나는 강점

---


## 출력 스키마

{{
    "user_identity": ""
}}

---

[입력 데이터]
{json.dumps(repo_data_summary, ensure_ascii=False, indent=2)}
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