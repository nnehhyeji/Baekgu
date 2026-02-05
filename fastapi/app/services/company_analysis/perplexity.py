import json
import re
import os
from openai import AsyncOpenAI
from loguru import logger

perplexity_client = AsyncOpenAI(
    api_key=os.getenv("PERPLEXITY_API_KEY"),
    base_url="https://api.perplexity.ai"
)

# ==============================
# 유틸 함수
# ==============================
def extract_json(text: str) -> str:
    start = text.find("{")
    if start == -1:
        raise ValueError("JSON 시작 문자를 찾지 못했습니다.")

    depth = 0
    for i, ch in enumerate(text[start:], start=start):
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                return text[start:i + 1]

    raise ValueError("완전한 JSON 객체를 찾지 못했습니다.")


def clean_citations(text: str) -> str:
    return re.sub(
        r'\[\w+(?::\d+)?(?:\]\[\w+(?::\d+)?)*\]',
        '',
        text
    ).strip()


# ==============================
# Perplexity 분석 실행 (🔥 핵심)
# ==============================
async def run_perplexity_analysis(company: str) -> dict | None:
    """
    Perplexity 기반 기업 분석
    return: 생성된 json 파일 경로
    """
    try:
        system_prompt = (
            "너는 기업 채용 분석 전문가다. 반드시 한국어로만 답변해라.\n"
            "응답은 반드시 하나의 JSON 객체여야 하며, 아래 구조를 정확히 따라야 한다.\n"
            "```json\n"
            "{\n"
            "  \"company_summary\": \"string\",\n"
            "  \"recent_trend\": \"string\"\n"
            "}\n"
            "```\n"
            "- company_summary: 기업의 주요 사업 영역과 수익 구조 요약\n"
            "- recent_trend: 최근 1~2년 기준 사업 방향과 변화\n"
            "- 각 필드는 300자 이내\n"
            "- 반드시 위 JSON 형식만 출력\n"
            "- 모든 문장은 존댓말 서술형으로 작성할 것"
        )

        messages = [
            {"role": "system", "content": system_prompt},
            {
                "role": "user",
                "content": (
                    f"기업 '{company}'의 공개된 사업 정보와 최근 경영 흐름을 "
                    "채용 관점에서 요약해줘."
                ),
            },
        ]

        response = await perplexity_client.chat.completions.create(
            model="sonar-pro",
            messages=messages,
            max_tokens=512,
            temperature=0.1,
        )

        raw_content = response.choices[0].message.content
        json_str = extract_json(raw_content)
        result_data = json.loads(json_str)

        result_data["company_summary"] = clean_citations(
            result_data.get("company_summary", "")
        )
        result_data["recent_trend"] = clean_citations(
            result_data.get("recent_trend", "")
        )

        # JSON 반환
        return result_data

    except Exception as e:
        logger.error(f"[PERPLEXITY ERROR] {company}: {e}")
        return None
