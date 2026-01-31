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
    prompt = f"""
    [역할] 채용 담당자 관점에서 이 지원자가 해당 공고에 적합한 이유를 설명.
    [규칙]
    - JSON 형식 {{"reason": "..."}} 만 출력.
    - 1~2문장으로 간결하고 설득력 있게.
    - 지원자의 경험/스택과 공고의 요건을 연결할 것.

    [공고] {job_role}
    {", ".join(job_info)}

    [지원자 스택] {", ".join(user_skills)}
    [지원자 경험] {", ".join(user_exp)}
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