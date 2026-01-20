def build_commit_snippet(commit_data: dict, max_messages: int = 15) -> dict:
    """
    커밋 메타데이터에서
    - 작성자 목록
    - 대표 커밋 메시지 일부
    만 추출
    """
    commits = commit_data.get("commits", [])

    authors = sorted({c["author_name"] for c in commits})

    # 앞쪽 + 뒤쪽에서 메시지 샘플링
    messages = [c["message"] for c in commits]
    sample_messages = (
        messages[: max_messages // 2]
        + messages[-max_messages // 2 :]
    )

    return {
        "total_commits": commit_data.get("total_commits"),
        "authors": authors,
        "sample_messages": sample_messages
    }


def summarize_commit_style_with_llm(commit_summary: dict, client) -> str:
    prompt = f"""
아래는 GitHub 프로젝트의 커밋 요약 정보입니다.

[커밋 개수]
{commit_summary["total_commits"]}

[작성자 목록]
{commit_summary["authors"]}

[대표 커밋 메시지]
{commit_summary["sample_messages"]}

이 정보를 바탕으로 아래를 분석하세요.

1. 협업 여부 (개인 / 다인 협업)
2. 개발 스타일
   - 커밋 단위 (작은 커밋 / 큰 커밋)
   - 작업 성격 (기능 중심, 수정 중심 등)
3. 개발자의 개발 습관 또는 특징

---

### 출력 형식 (JSON)

{{
  "collaboration": "",
  "development_style": "",
  "developer_traits": ""
}}
"""

    response = client.responses.create(
        model="gpt-4o-mini",
        input=prompt,
        temperature=0.2
    )

    return response.output_text.strip()


import json
from openai import OpenAI
import os
from dotenv import load_dotenv

load_dotenv()

client = OpenAI(
    api_key=os.getenv("GMS_API_KEY"),
    base_url=os.getenv("GMS_BASE_URL")
)

OWNER='thstmddns'
REPO = 'NaturalProject'

# 커밋 메타데이터 로드
with open(
    rf"C:\Users\SSAFY\Desktop\S14P11B111\문경진\github_crawl\{REPO}\{OWNER}_{REPO}_commit_metadata.json",
    encoding="utf-8"
) as f:
    commit_data = json.load(f)

commit_summary = build_commit_snippet(commit_data)

commit_style_analysis = summarize_commit_style_with_llm(
    commit_summary,
    client
)

import os
import json
import re

def extract_json_object(text: str) -> dict:
    """
    LLM 응답에서 JSON 객체만 안전하게 추출해서 dict로 변환.
    - ```json ... ``` 코드펜스 제거
    - 앞뒤 설명 텍스트가 섞여도 { ... } 구간만 잡아서 파싱
    """
    if not text or not text.strip():
        raise ValueError("commit_style_analysis가 비어있습니다. (LLM 응답이 빈 문자열)")

    s = text.strip()

    # 1) 코드펜스 제거
    s = re.sub(r"^```(?:json)?\s*", "", s, flags=re.IGNORECASE)
    s = re.sub(r"\s*```$", "", s)

    # 2) JSON 객체 구간 추출 (가장 바깥 { ... })
    start = s.find("{")
    end = s.rfind("}")
    if start == -1 or end == -1 or end < start:
        raise ValueError(f"JSON 객체를 찾지 못했습니다. 원문 일부:\n{s[:200]}")

    s = s[start:end+1]

    # 3) 파싱
    return json.loads(s)


def save_commit_style_summary(commit_style_analysis: str):
    output_dir = r"C:\Users\SSAFY\Desktop\S14P11B111\문경진\github_crawl\summary\commit_summary"
    os.makedirs(output_dir, exist_ok=True)

    output_path = os.path.join(output_dir, "commit_style_summary.json")

    data = extract_json_object(commit_style_analysis)

    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    print(f"커밋 스타일 요약 저장 완료: {output_path}")


save_commit_style_summary(commit_style_analysis)

