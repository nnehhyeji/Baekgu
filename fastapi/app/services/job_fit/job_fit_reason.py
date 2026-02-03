# app/services/scoring/reasoning.py
import os
import json
from openai import AsyncOpenAI # 비동기 클라이언트

client = AsyncOpenAI(
    api_key=os.getenv("GMS_API_KEY"),
    base_url=os.getenv("GMS_GPT_BASE_URL")
)

async def generate_reason_async(job_role: str, job_info: list, user_exp: list, user_skills: list):
    """
    GPT-4o-mini를 사용하여 추천 사유 생성
    """
    job_info_str = "\n".join(f"- {i}" for i in job_info)
    user_exp_str = "\n".join(f"- {i}" for i in user_exp)
    user_skills_str = ", ".join(user_skills)
    prompt = f"""
    아래에는 하나의 채용 공고 정보와 한 사용자의 프로젝트 경험 및 기술 스택이 주어진다.

이 공고는 이미 사용자에게 "적합한 공고"로 선별된 상태다.
너의 역할은, **이 사용자가 왜 이 공고에 적합한지**를
채용 담당자의 관점에서 명확하고 설득력 있게 설명하는 것이다.

[작성 규칙]
- 주어진 정보에 기반하여 연결 근거를 설명하라
- 사용자에 대한 정보는 공고 정보가 아닌, 사용자 프로젝트 경험 요약과 사용자 기술 스택만 참고하라.
- 나열식이 아니라 문장 형태로 1문장 ~ 2문장 분량으로 작성하라
- 너무 추상적인 표현은 피하고, 실제 업무 및 기술 연결을 중심으로 작성하라
- 출력은 JSON 형식만 허용한다
- 키는 반드시 "reason" 하나만 사용하라

---

[채용 공고 정보]
직무: {job_role}

공고 내용:
{job_info_str}

---

[사용자 프로젝트 경험 요약]
{user_exp_str}

---

[사용자 기술 스택]
{user_skills_str}

---

위 정보를 바탕으로,
이 사용자가 왜 이 채용 공고에 적합한지 설명하라.
    """

    try:
        response = await client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "You are a strict JSON extractor."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3
        )
        content = response.choices[0].message.content.strip()
        # 마크다운 제거 처리 (```json ... ```)
        if content.startswith("```"):
            content = content.split("\n", 1)[1].rsplit("\n", 1)[0]
            
        return json.loads(content)
    except Exception as e:
        print(f"AI 생성 실패: {e}")
        return {"reason": "상세 분석을 생성하는 중 오류가 발생했습니다."}