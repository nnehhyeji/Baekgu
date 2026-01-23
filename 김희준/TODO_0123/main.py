import json
import re
import os
from dotenv import load_dotenv
from openai import OpenAI

def extract_json(text: str) -> str:
    # 첫 번째 { 위치 찾기
    start = text.find("{")
    if start == -1:
        raise ValueError("JSON 시작 문자 '{'를 찾지 못했습니다.")
    
    # 중괄호 균형을 세며 마지막 } 위치 찾기
    depth = 0
    end = None
    for i, ch in enumerate(text[start:], start=start):
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                end = i
                break

    if end is None:
        raise ValueError("완전한 JSON 객체를 찾지 못했습니다.")

    return text[start:end+1]

# [1], [2][3], [1][2][4] 등 모든 출처 표식 제거
def clean_citations(text: str) -> str:   
    return re.sub(r'\[\w+(?::\d+)?(?:\]\[\w+(?::\d+)?)*\]', '', text).strip()

def save_company_info_to_json(company_name: str):
    # 1. Perplexity API 설정    
    PERPLEXITY_API_KEY = os.getenv('PERPLEXITY_API_KEY')
    client = OpenAI(api_key=PERPLEXITY_API_KEY, base_url="https://api.perplexity.ai")

    # 2. 프롬프트 구성 (예시 JSON 구조 명시)
    system_prompt = (
        "너는 채용 분석 전문가야. 반드시 한국어로만 답변해줘.\n"
        "응답은 반드시 하나의 JSON 객체여야 하고, 아래 구조를 따라야 해.\n"
        "```json\n"
        "{\n"
        "  \"company_summary\": \"string\",\n"
        "  \"recent_trend\": \"string\"\n"
        "}\n"
        "```\n"
        "- company_summary: 해당 기업의 주요 사업, 인재상, 채용 시 강조하는 핵심 가치를 간단히 요약.\n"
        "- recent_trend: 최근 6개월 내 채용 소식, 신규 프로젝트, 투자 유치 등 구직자가 참고할 핵심 동향.\n"
        "각 필드는 반드시 한글 기준 300자를 넘기지 마."
        "반드시 위의 키와 JSON 형식을 지켜줘."
    )

    messages = [
        {
            "role": "system",
            "content": system_prompt,
        },
        {
            "role": "user",
            "content": f"기업 '{company_name}'에 대한 정보를 채용 관점에서 요약해줘.",
        },
    ]

    try:
        # 3. API 호출 (수정된 부분)
        response_format = {
            "type": "json_schema",
            "json_schema": {
                "name": "company_info",
                "strict": True,
                "schema": {
                    "type": "object",
                    "properties": {
                        "company_summary": {
                            "type": "string",
                            "description": "기업의 주요 사업, 인재상, 채용 시 강조하는 핵심 가치 요약",
                            "maxLength": 300
                        },
                        "recent_trend": {
                            "type": "string", 
                            "description": "최근 6개월 내 채용 소식, 신규 프로젝트, 투자 유치 등 동향",
                            "maxLength": 300
                        }
                    },
                    "required": ["company_summary", "recent_trend"],
                    "additionalProperties": False
                }
            }
        }

        response = client.chat.completions.create(
            model="sonar-pro",
            messages=messages,
            response_format=response_format, 
            max_tokens=512,
            temperature=0.1,
        )

        raw_content = response.choices[0].message.content

        # 4. JSON 부분만 추출 (혹시 모를 reasoning 텍스트 제거용)
        json_str = extract_json(raw_content)

        # 5. JSON 파싱
        result_data = json.loads(json_str)

        result_data["company_summary"] = clean_citations(result_data["company_summary"])
        result_data["recent_trend"] = clean_citations(result_data["recent_trend"])

        # 필수 키가 없으면 기본값 채우기 등 최소 검증
        if "company_summary" not in result_data:
            result_data["company_summary"] = ""
        if "recent_trend" not in result_data:
            result_data["recent_trend"] = ""

        # 6. JSON 파일로 저장
        filename = f"{company_name}_info.json"
        with open(filename, "w", encoding="utf-8") as f:
            json.dump(result_data, f, ensure_ascii=False, indent=4)

        print(f"성공: {company_name}의 정보가 '{filename}'에 저장되었습니다.")
        return result_data

    except Exception as e:
        # 디버깅을 위한 로그 강화
        print(f"오류 발생 ({company_name}): {e}")
        try:
            # response가 존재한다면 원본 컨텐츠도 찍어보기
            print("원본 응답 내용:")
            print(raw_content)
        except NameError:
            # response가 생성되기 전에 에러 난 경우
            pass
        return None


# --- 실행 예시 ---
target_company = "디와이"
save_company_info_to_json(target_company)
