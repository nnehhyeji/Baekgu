'''
1️⃣ 레포 클론
2️⃣ 파일 단위로 분해
3️⃣ 파일마다 핵심만 요약 (LLM 여러 번)
4️⃣ 요약본만 모아서
5️⃣ "이 프로젝트는 이런 프로젝트"라고 최종 분석 (LLM 1번)
'''
import os
from pathlib import Path
from typing import List, Dict

# ==============================
# 레포 분석용 코드 로더
# ==============================

ALLOWED_EXTENSIONS = (
    ".py", ".js", ".ts", ".sql",
    ".yml", ".yaml", ".md"
) # 필요한 파일을 확장자로 구분해서 가져오기

EXCLUDE_DIRS = {
    # Git / VCS
    ".git",
    ".svn",
    ".hg",

    # IDE / Editor 설정
    ".idea",
    ".vscode",
    ".metadata",
    ".settings",

    # Python
    "__pycache__",
    ".pytest_cache",
    ".mypy_cache",
    ".ruff_cache",
    ".tox",
    ".venv",
    "venv",

    # Node / Frontend
    "node_modules",
    ".next",
    ".nuxt",
    ".svelte-kit",

    # Build / Output
    "dist",
    "build",
    "out",
    "target",

    # Logs / Temp
    "logs",
    "tmp",
    "temp",

    # OS
    ".DS_Store",
    "Thumbs.db"
}# 필요없는 파일 확장자로 거르기 

def load_repo_as_analysis_input(repo_root: str) -> List[Dict]:
    """
    로컬 GitHub 레포를 순회하면서
    LLM 분석용 입력 형태로 코드 수집
    """
    repo_files = []

    for root, dirs, files in os.walk(repo_root):
        # 불필요한 디렉토리 제거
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


REPO_PATH = r"C:\Users\SSAFY\Desktop\S14P11B111\문경진\github_crawl\NaturalProject"

repo_files = load_repo_as_analysis_input(REPO_PATH)

#  파일 내용이 길 경우: 앞 head_len + 뒤 tail_len 만 사용 (토큰 폭발 방지)
def make_snippet_for_llm(text: str, head_len=1500, tail_len=1500) -> str:
   
    if len(text) <= head_len + tail_len:
        return text

    head = text[:head_len]
    tail = text[-tail_len:]

    return (
        head
        + "\n\n# --- truncated ---\n\n"
        + tail
    )


# snippet 기준으로 개별 파일 분석
def summarize_file_with_llm(path: str, content: str, client) -> dict:
    snippet = make_snippet_for_llm(content)

    prompt = f"""
아래는 프로젝트의 일부 파일입니다.

[파일 경로]
{path}

[코드 일부]
{snippet}

이 파일을 분석하여 아래 정보를 **빠짐없이 추출하세요**.

### 1. 사용 언어 / 기술
- 사용 언어 : 이 파일에서 사용된 프로그래밍 언어
- 기술 : 사용 중인 프레임워크 또는 주요 라이브러리

### 2. 파일의 역할과 핵심 기능
- 이 파일이 프로젝트 전체에서 담당하는 역할
- 사용자 또는 서비스 관점에서의 핵심 기능
- 핵심 기능을 구현하는 핵심 코드

### 3. 프로젝트 주제 관련 힌트
- 이 파일을 통해 추론할 수 있는 프로젝트 주제

---

### 출력 형식 (JSON)
아래 JSON 형식을 **반드시 그대로** 사용하세요.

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
        model="gpt-4o-mini", # 싼 크레딧으로 일단 함
        input=prompt,
        temperature=0.2
    )

    return {
        "path": path,
        "summary": response.output_text.strip()
    }


# 레포 전체를 개별 파일별로 분석해서 요약한거 모으기
def summarize_all_files(repo_files: list, client) -> list:
    summaries = []

    total = len(repo_files)
    for idx, f in enumerate(repo_files, 1):
        print(f"[{idx}/{total}] 요약 중: {f['path']}")

        try:
            result = summarize_file_with_llm(
                path=f["path"],
                content=f["content"],
                client=client
            )
            summaries.append(result)
        except Exception as e:
            print(f"❌ 요약 실패: {f['path']} | {e}")

    return summaries

from openai import OpenAI
import os
from dotenv import load_dotenv

load_dotenv()

client = OpenAI(
    api_key=os.getenv("GMS_API_KEY"),
    base_url=os.getenv("GMS_BASE_URL")
)

# repo_files: 필터링 완료된 분석 대상 파일들
file_summaries = summarize_all_files(repo_files, client)

# 특정 경로에 파일 저장
import json 
def save_file_summaries(file_summaries):
    output_dir = r"C:\Users\SSAFY\Desktop\S14P11B111\문경진\github_crawl\summary\repo_divided_summary"
    os.makedirs(output_dir, exist_ok=True)

    for item in file_summaries:
        # 경로를 파일명으로 안전하게 변환
        filename = item["path"].replace("/", "__").replace("\\", "__") + ".json"
        save_path = os.path.join(output_dir, filename)

        with open(save_path, "w", encoding="utf-8") as f:
            json.dump(item, f, ensure_ascii=False, indent=2)

        print(f"저장: {filename}")

save_file_summaries(file_summaries)

# 프로젝트 레포를 필요한 레포만 꺼내서 분석 및 요약할 때 드는 크레딧 : 100
