from openai import AsyncOpenAI
from loguru import logger
import os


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
해당 직무가 IT 개발 직무인지 판단하는 AI다.

[True로 판단하는 직무 기준]
- 백엔드, 프론트엔드, 풀스택 개발 직무
- 웹, 서버, API, 플랫폼, 소프트웨어 개발 직무
- 모바일 앱(Android/iOS), 클라이언트 개발 직무
- AI, 머신러닝, 데이터, 데이터 엔지니어링 관련 개발 직무
- 게임, 시스템, 인프라, 클라우드, DevOps, 보안 등 IT 개발 직무
- 위 항목들과 직접적으로 연관된 IT 개발 직무 전반

[False로 판단하는 기준]
- 개발 업무가 아닌 기획, 운영, 영업, 마케팅, 디자인 직무
- 단순 IT 지원, 시스템 운영, 헬프데스크, 유지보수 위주 직무
- 개발 결과물을 직접 구현하지 않는 직무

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
        logger.error(f"⚠️ 직무 분류 중 에러 발생: {e}")
        return False