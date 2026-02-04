import os
from openai import AsyncOpenAI


client = AsyncOpenAI(
    api_key=os.getenv("GMS_API_KEY"),
    base_url=os.getenv("GMS_GPT_BASE_URL")
)

JOB_ROLE_CACHE = {}

async def is_it_job_role(job_role: str) -> bool:
    # 직무명이 없거나 비어있으면 바로 False
    if not job_role or not job_role.strip():
        return False
    
    # 이미 물어본 직무라면 API 호출 없이 바로 결과 반환
    if job_role in JOB_ROLE_CACHE:        
        return JOB_ROLE_CACHE[job_role]
    prompt = f"""
너는 채용 직무명을 보고,
해당 직무가 아래 개발 직무들과
직접적으로 관련된 개발 직무인지 판단하는 AI다.

[True로 판단하는 직무 기준]
- 백엔드 개발 또는 서버/API 개발과 관련된 직무
- 프론트엔드 또는 웹/클라이언트 개발과 관련된 직무
- AI / 머신러닝 / 데이터 기반 모델 또는 시스템 개발 직무

※ 위 개발 직무들과 직접적인 개발 업무로
연결되지 않는 경우에는
IT 관련 직무처럼 보이더라도 False를 출력하라.

직무명:
{job_role}

출력 규칙:
- True 또는 False 중 하나만 출력
- 설명, 문장, 따옴표 절대 금지
"""

    try:
        response = await client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "You are a strict boolean classifier."},
                {"role": "user", "content": prompt}
            ],
            temperature=0
        )

        temp_result = response.choices[0].message.content.strip()
        result = (temp_result == "True")

        # 캐시에 저장
        JOB_ROLE_CACHE[job_role] = result
        
        return result

    except Exception as e:
        print(f"⚠️ 직무 분류 중 에러 발생: {e}")
        return False 