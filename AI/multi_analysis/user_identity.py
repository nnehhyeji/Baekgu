import json, requests
from dotenv import load_dotenv
import os, re

load_dotenv()

OWNER = 'Teddysir'

gms_api_key = os.getenv('GMS_API_KEY')
gms_base_url = os.getenv('GMS_BASE_URL')

def safe_json_load(text: str) -> dict:
    """
    LLM 출력에서
    - ```json ``` 코드블록 제거
    - 앞뒤 잡음 제거
    - JSON 파싱
    """
    if not text:
        raise ValueError("Empty response")

    # 1. 코드 블록 제거 (```json ... ```)
    text = re.sub(r"^```(?:json)?\s*", "", text.strip(), flags=re.IGNORECASE)
    text = re.sub(r"\s*```$", "", text.strip())

    # 2. JSON 객체만 추출 (혹시 앞뒤 잡문이 있을 경우)
    start = text.find("{")
    end = text.rfind("}")
    if start == -1 or end == -1:
        raise ValueError("No JSON object found")

    text = text[start:end + 1]

    # 3. JSON 파싱
    return json.loads(text)

repo1_path = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\single_analysis\potato-club_GamzaServerBack_single_analysis.json"
with open(repo1_path, "r", encoding="utf-8") as f:
    repo1_analysis = json.load(f)

repo1_analysis_text = json.dumps(
    repo1_analysis,
    ensure_ascii=False,
    indent=2
)

repo2_path = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\single_analysis\team-algogo_algogo_server_single_analysis.json"
with open(repo1_path, "r", encoding="utf-8") as f:
    repo2_analysis = json.load(f)

repo2_analysis_text = json.dumps(
    repo2_analysis,
    ensure_ascii=False,
    indent=2
)

repo3_path = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\single_analysis\Teddysir_LeicaKorea-Web_single_analysis.json"
with open(repo3_path, "r", encoding="utf-8") as f:
    repo3_analysis = json.load(f)

repo3_analysis_text = json.dumps(
    repo3_analysis,
    ensure_ascii=False,
    indent=2
)


portfolio_path = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\portfolio_ocr\output\portfolio_structured_summary.json"
with open(portfolio_path, "r", encoding="utf-8") as f:
    structured_portfolio = json.load(f) 

# structured_portfolio = None # 임시
portfolio_text = json.dumps(
    structured_portfolio,
    ensure_ascii=False,
    indent=2
) if structured_portfolio else "(제공되지 않음)"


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

## 입력 데이터

[repo1 분석 결과]
{repo1_analysis_text}

[repo2 분석 결과]
{repo2_analysis_text}

[repo3 분석 결과]
{repo3_analysis_text}

[포트폴리오 구조화 요약]
{portfolio_text}
"""



def multi_repo_analysis(
    gms_api_key: str,
    gms_base_url: str,
    prompt
) -> str:

    headers = {
        "Content-Type": "application/json",
        "x-goog-api-key": gms_api_key,
    }

    payload = {
        "contents": [
            {
                "parts": [
                    {
                        "text": prompt
                    }
                ]
            }
        ]
    }

    response = requests.post(
        gms_base_url,
        headers=headers,
        json=payload,
        timeout=90
    )

    response.raise_for_status()
    data = response.json()

    return data["candidates"][0]["content"]["parts"][0]["text"].strip()


raw_result = multi_repo_analysis(
    gms_api_key=gms_api_key,
    gms_base_url=gms_base_url,
    prompt=prompt
)

result = safe_json_load(raw_result)


output_dir = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\multi_analysis"
os.makedirs(output_dir, exist_ok=True)

output_path = os.path.join(output_dir, f"{OWNER}_identity.json")

with open(output_path, "w", encoding="utf-8") as f:
    json.dump(result, f, ensure_ascii=False, indent=2)
    
print(f"✅ 분석 결과 저장 완료: {output_path}")