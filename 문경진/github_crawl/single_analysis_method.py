import os
import json
import re
from pathlib import Path
from typing import List, Dict
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

client = OpenAI(
    api_key=os.getenv("GMS_API_KEY"),
    base_url=os.getenv("GMS_BASE_URL")
)


### 개별 파일 내 코드가 너무 길 때, 처음 1500자와 끝 1500자만 input으로 넣어서 분석 및 요약
def make_snippet_for_llm(text: str, head_len=1500, tail_len=1500) -> str:
    if len(text) <= head_len + tail_len:
        return text
    return (
        text[:head_len]
        + "\n\n# --- truncated ---\n\n"
        + text[-tail_len:]
    )
########################################################################################


### json 로드 시 불필요한 노이즈 제거
def safe_json_loads(text: str) -> dict:
    cleaned = re.sub(r"```(?:json)?", "", text).strip()
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start == -1 or end == -1:
        raise ValueError("JSON 파싱 실패")
    return json.loads(cleaned[start:end+1])
########################################################################################


### 레포 파일 중에 확장자 기준으로 필요한 파일만 로드해서 repo_files에 추가
ALLOWED_EXTENSIONS = (
    ".py", ".js", ".ts", ".sql",
    ".yml", ".yaml", ".md", ".java"
)

EXCLUDE_DIRS = {
    ".git", ".svn", ".hg",
    ".idea", ".vscode", ".metadata", ".settings",
    "__pycache__", ".pytest_cache", ".mypy_cache",
    ".ruff_cache", ".tox", ".venv", "venv",
    "node_modules", ".next", ".nuxt", ".svelte-kit",
    "dist", "build", "out", "target",
    "logs", "tmp", "temp",
    ".DS_Store", "Thumbs.db"
}

def load_repo_as_analysis_input(repo_root: str, ALLOWED_EXTENSIONS=ALLOWED_EXTENSIONS, EXCLUDE_DIRS=EXCLUDE_DIRS) -> List[Dict]:
    repo_files = []

    for root, dirs, files in os.walk(repo_root):
        dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS]

        for file in files:
            if not file.endswith(ALLOWED_EXTENSIONS):
                continue
            if file.startswith("."):
                continue

            path = os.path.join(root, file)
            try:
                content = Path(path).read_text(
                    encoding="utf-8",
                    errors="ignore"
                )
            except Exception:
                continue

            repo_files.append({
                "path": os.path.relpath(path, repo_root),
                "content": content
            })

    return repo_files
########################################################################################


### 개별 파일 단위 요약 및 분석
MODEL_NAME = 'gpt-4o-mini'
def summarize_file_with_llm(path: str, content: str, client, MODEL_NAME=MODEL_NAME) -> dict:
    snippet = make_snippet_for_llm(content)

    prompt = f"""
아래는 프로젝트의 일부 파일입니다.

[파일 경로]
{path}

[코드 일부]
{snippet}

이 파일을 분석하여 아래 정보를 **빠짐없이 추출하세요**.

### 1. 사용 언어 / 기술
### 2. 파일의 역할과 핵심 기능
### 3. 프로젝트 주제 관련 힌트

출력은 반드시 JSON 형식으로 하세요.

{{
  "language": "",
  "technologies": [],
  "role": "",
  "key_features": [],
  "key_code": [],
  "project_hints": []
}}
"""

    response = client.responses.create(
        model=MODEL_NAME,
        input=prompt,
        temperature=0.2
    )

    return {
        "path": path,
        "summary": response.output_text.strip()
    }
########################################################################################


### 배치 처리
def split_into_batches(items: list, batch_size: int):
    return [
        items[i:i + batch_size]
        for i in range(0, len(items), batch_size)
    ]
########################################################################################


### 배치 단위 의미 요약
def summarize_batch_semantic(batch_data: dict, client: OpenAI, model: str) -> dict:
    compact = [
        {"path": i["path"], "summary": i["summary"]}
        for i in batch_data["summaries"]
    ]

    prompt = f"""
너는 **개발자 프로젝트 레포지토리의 '배치 단위 의미 요약 AI'**다.

아래는 파일 요약 10개 묶음입니다.
이 묶음이 프로젝트에서 담당하는 기능을 JSON으로 요약하세요.

{{
  "batch_id": {batch_data["batch_id"]},
  "languages": [],
  "technologies": [],
  "batch_role": "",
  "key_features": [],
  "related_files": [],
  "project_hints": []
}}

[입력]
{json.dumps(compact, ensure_ascii=False)}
"""

    response = client.responses.create(
        model=model,
        input=prompt,
        temperature=0.2
    )

    result = safe_json_loads(response.output_text)
    result["batch_id"] = batch_data["batch_id"]
    return result
#######################################################################################



### 배치 단위로 요약된 내용들을 바탕으로 최종 레포 분석에 사용할 프롬프트 구성
def build_final_project_prompt(
    batch_semantic_summaries: list,
    repo_analysis_id: str
) -> str:

    return f"""
너는 **개발자 프로젝트 레포지토리 종합 분석 AI**다.

아래에 제공된 정보는
하나의 프로젝트를 구성하는 **기능 단위 배치 요약들**이다.

이 배치 요약들을 종합하여,
해당 프로젝트를 **채용 담당자가 이해할 수 있는 수준으로**
명확하고 구조적으로 분석하라.

---

## 분석 목표 (중요)

- 이 프로젝트가 어떤 **서비스/도메인**의 프로젝트인지 설명할 것
- 단순 나열이 아니라, **기능 단위로 재구성**할 것
- 각 기능이
  - 무엇을 하는 기능인지
  - 어떻게 구현되었는지
  - 현업에서 일반적으로 쓰이는 방식과 비교했을 때 어떤 수준인지
  - 이 기능의 강점은 무엇인지
  - 향후 어떻게 개선할 수 있는지
  를 모두 포함할 것

---

## 분석 시 반드시 포함할 관점

### 1. 프로젝트 개요
- 이 프로젝트는 어떤 목적의 서비스인가?
- 어떤 사용자 문제를 해결하려는 프로젝트인가?

### 2. 기술 스택
- 사용된 언어, 프레임워크, 라이브러리를 정리하되
- **배치 요약에 근거하여 추론 가능한 것만 포함**

### 3. 핵심 기능 분석 (가장 중요)
- 프로젝트의 핵심 기능들을 **의미 단위로 2~5개 정도** 선정
- 각 기능은 아래 구조를 **반드시 모두 채워서** 분석

---

## 반드시 지켜야 할 출력 규칙 (매우 중요)

- **JSON 형식으로만 출력**
- 아래에 제시된 JSON 스키마를 **그대로 유지**
- 기술명 / 프레임워크 / 라이브러리는 영어 유지
- 설명 문장은 한국어로 작성
- core_features는 **배치 요약을 재조합하여 새롭게 정의**
- related_code_paths는 실제 배치 요약에 등장한 경로만 사용
- 추측 금지 (배치 요약에 없는 내용은 쓰지 말 것)

---

## 입력: 배치 단위 의미 요약
{json.dumps(batch_semantic_summaries, ensure_ascii=False)}

---

## 출력 JSON 형식 (반드시 그대로 사용)

{{
  "repo_analysis_id": "{repo_analysis_id}",
  "project_domain": "",
  "tech_stack": {{
    "frameworks": [],
    "libraries": []
  }},
  "core_features": [
    {{
      "feature_name": "",
      "feature_description": "",
      "implementation": {{
        "implementation_method": "",
        "related_code_paths": []
      }},
      "industry_standard_comparison": {{
        "standard_approach": "",
        "comparison_result": ""
      }},
      "strengths": [],
      "future_development_suggestions": [
        {{
          "suggestion": "",
          "expected_effect": ""
        }}
      ]
    }}
  ],
  "collaboration_style": ""
}}
"""
###########################################################################


### 배치 의미 요약들을 바탕으로 프로젝트 최종 분석 수행
def analyze_project_from_batches(
    batch_semantic_summaries: list,
    client,
    model: str,
    repo_analysis_id: str
) -> dict:
    """
    
    """
    prompt = build_final_project_prompt(
        batch_semantic_summaries=batch_semantic_summaries,
        repo_analysis_id=repo_analysis_id
    )

    response = client.responses.create(
        model=model,
        input=prompt,
        temperature=0.2
    )

    return safe_json_loads(response.output_text)
#################################################################


### GitHub API로 언어 사용량 가져오기
import requests

def fetch_repo_languages(
    owner: str,
    repo: str,
    github_token: str | None = None
) -> dict:
    """
    GitHub REST API를 사용해 레포의 언어별 사용량(bytes)을 가져온다.
    반환 예:
    {
        "Python": 27171,
        "Java": 502130,
        ...
    }
    """
    url = f"https://api.github.com/repos/{owner}/{repo}/languages"

    headers = {
        "Accept": "application/vnd.github+json"
    }

    if github_token:
        headers["Authorization"] = f"Bearer {github_token}"

    response = requests.get(url, headers=headers, timeout=10)
    response.raise_for_status()

    return response.json()
###################################################################


### 주요 언어만 추출해서 사용량별로 정렬
PROGRAMMING_LANGUAGES = {
    "Python", "Java", "JavaScript", "TypeScript",
    "C", "C++", "C#", "Go", "Rust",
    "Kotlin", "Swift",
    "PHP", "Ruby",
    "R",
    "Scala",
    "MATLAB",
    "Dart"
}

def extract_main_languages(
    languages_raw: dict,
    whitelist: set
) -> list[str]:
    """
    GitHub API 결과에서
    whitelist에 포함된 언어만 추출 후
    사용량(bytes) 기준 내림차순 정렬
    """
    filtered = {
        lang: bytes_
        for lang, bytes_ in languages_raw.items()
        if lang in whitelist
    }

    sorted_langs = sorted(
        filtered.items(),
        key=lambda x: x[1],
        reverse=True
    )

    return [lang for lang, _ in sorted_langs]

#####################################################


### github 레포의 주요 사용 언어 리스트 반환
def get_repo_main_languages(
    owner: str,
    repo: str,
    github_token: str | None = None,
    whitelist: set = PROGRAMMING_LANGUAGES
) -> list[str]:
    """
    GitHub 레포의 주요 사용 언어 리스트 반환
    """
    raw = fetch_repo_languages(
        owner=owner,
        repo=repo,
        github_token=github_token
    )

    return extract_main_languages(
        languages_raw=raw,
        whitelist=whitelist
    )
###############################################################


### commit snippet 생성
def build_commit_snippet(commit_data: dict, max_messages: int = 15) -> dict:
    commits = commit_data.get("commits", [])

    authors = sorted({c["author_name"] for c in commits})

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
##################################################################


### commit 스타일 분석 및 요약 by LLM
def summarize_commit_style_with_llm(
    commit_summary: dict,
    client,
    model: str
) -> str:
    prompt = f"""

아래는 GitHub 프로젝트의 커밋 요약 정보입니다.
{commit_summary}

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
        model=model,
        input=prompt,
        temperature=0.2
    )

    return response.output_text.strip()
########################################################


### 커밋 요약 전체 함수
# summary_method.py

def analyze_commit_style(
    commit_metadata: dict,
    client,
    model: str,
    max_messages: int = 15
) -> dict:
    """
    커밋 메타데이터 → 커밋 스타일 분석(JSON)
    """
    snippet = build_commit_snippet(
        commit_data=commit_metadata,
        max_messages=max_messages
    )

    raw = summarize_commit_style_with_llm(
        commit_summary=snippet,
        client=client,
        model=model
    )

    return safe_json_loads(raw)
