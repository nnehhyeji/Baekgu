import json
import os
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

# ==============================
# 1. 경로 설정
# ==============================
USER_ANALYSIS_PATH = r"C:\Users\SSAFY\Desktop\S14P11B111\문경진\multi_repo_analysis\HTTP501_multi_repo_analysis_result.json"
JOB_POSTING_PATH = r"C:\Users\SSAFY\Desktop\S14P11B111\문경진\crawling\output\employ_notice\AK아이에스.json"

# ==============================
# 2. OpenAI Client
# ==============================
client = OpenAI(
    api_key=os.getenv("GMS_API_KEY"),
    base_url=os.getenv("GMS_GPT_BASE_URL")
)

MODEL_NAME = "gpt-4o-mini"  # 가볍고 충분

# ==============================
# 3. 데이터 로드
# ==============================
def load_json(path: str) -> dict:
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)

user_profile = load_json(USER_ANALYSIS_PATH)
job_posting = load_json(JOB_POSTING_PATH)

# ==============================
# 4. 프롬프트 구성
# ==============================
def build_prompt(user_profile: dict, job_group: dict) -> str:
    return f"""
너는 채용 공고 적합도를 판단하는 AI다.

아래에는
1) 한 사용자의 기술 및 프로젝트 분석 결과
2) 하나의 채용 공고 정보
가 JSON 형식으로 주어진다.

두 정보를 비교하여,
해당 채용 공고가 이 사용자에게 얼마나 적합한지
아래 세 가지 중 하나로만 판단하라.

- HIGH
- LOW


[판단 기준]

[HIGH]
- 채용공고의 main_tasks가 부분적으로 연관되어 있거나
- required_skills 중 하나라도 간접적으로 연결된다.

[LOW]
- 채용공고의 main_tasks와 required_skills가
  사용자의 경험과 거의 관련이 없다.


[출력 규칙]
- 반드시 JSON 형식으로만 출력하라.
- fit_level은 반드시 "HIGH", "LOW" 중 하나여야 한다.
- fit_level 산정 이유를 reason에 1~3개 작성하라.
- fit_level이 경우에는 부족한 이유가 아닌, 적합한 이유만 작성하라.
- reason에 이유는 공고에서 요구되는 역량에 있어서 사용자 분석 결과에서 어떤 부분에 강점이 있는지 기술하라.
- JSON 파싱 오류가 발생하면 안 된다.

[JSON 출력 형식]
{{
  "fit_level": "HIGH | LOW",
  "reason": []
}}


[사용자 분석 결과]
{json.dumps(user_profile, ensure_ascii=False)}

[채용 공고 정보]
{json.dumps(job_group, ensure_ascii=False)}
"""

# ==============================
# 5. LLM 호출
# ==============================
def evaluate_job_fit(user_profile: dict, job_group: dict) -> dict:
    prompt = build_prompt(user_profile, job_group)

    response = client.chat.completions.create(
        model=MODEL_NAME,
        messages=[
            {"role": "system", "content": "You must output ONLY valid JSON. No explanations. No markdown."},
            {"role": "user", "content": prompt}
        ],
        temperature=0.2  
    )

    content = response.choices[0].message.content.strip()

    try:
        return json.loads(content)
    except json.JSONDecodeError:
        return {
            "fit_level": "ERROR",
            "raw_output": content
        }

# ==============================
# 6. 실행
# ==============================
if __name__ == "__main__":
    print("🔍 채용 공고 적합도 분석 시작\n")

    for idx, job_group in enumerate(job_posting.get("job_groups", []), start=1):
        print(f"📌 Job Group {idx}: {job_group.get('job_title')}")
        result = evaluate_job_fit(user_profile, job_group)

        print(json.dumps(result, ensure_ascii=False, indent=2))
        print("-" * 60)
