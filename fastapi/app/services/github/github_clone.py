import os
import subprocess
import requests
import json
from datetime import datetime
from pydantic import BaseModel
from typing import List, Dict, Optional
from dotenv import load_dotenv
from loguru import logger

load_dotenv()

# ==============================
# 요청 모델
# ==============================
class RepoRequest(BaseModel):
    owner: str
    repo: str
    access_token: str
    base_dir: Optional[str] = None
      

# ==============================
# JSON 안전 저장
# ==============================
def safe_json_dump(data: dict, file_path: str):
    os.makedirs(os.path.dirname(file_path), exist_ok=True)
    with open(file_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

# ==============================
# GitHub 레포 클론 + 커밋 수집
# ==============================
def collect_github_commits(request: RepoRequest) -> str:
    owner = request.owner
    repo = request.repo
    access_token = request.access_token
    BASE_DIR = request.base_dir or os.getenv("GITHUB_REPO_BASE_DIR")

    owner_path = os.path.join(BASE_DIR, owner)
    repo_path = os.path.join(owner_path, repo)
    os.makedirs(owner_path, exist_ok=True)
    if access_token:
        repo_url= f"https://{access_token}@github.com/{owner}/{repo}.git"
    else:
        repo_url = f"https://github.com/{owner}/{repo}.git"

    # 1️⃣ 레포 클론 또는 업데이트
    if not os.path.exists(repo_path):
        logger.info(f"Cloning {owner}/{repo} → {repo_path}")
        subprocess.run(["git", "clone", repo_url, repo_path], check=True)
    else:
        logger.info(f"이미 존재함: {repo_path} → Pull 최신화")
        subprocess.run(["git", "-C", repo_path, "pull"], check=True)

    # 2️⃣ 커밋 수집
    all_commits: List[Dict] = []
    page = 1
    
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "repo-analysis-bot",
        "Authorization": f"Bearer {access_token}" # 또는 f"token {access_token}"
    }

    while True:
        url = f"https://api.github.com/repos/{owner}/{repo}/commits"
        params = {"per_page": 100, "page": page}
        response = requests.get(url, headers=headers, params=params)
        response.raise_for_status()
        commits = response.json()
        if not commits:
            break
        all_commits.extend(commits)
        page += 1

    # 3️⃣ 커밋 구조화
    structured_commits = []
    for c in all_commits:
        commit_info = c.get("commit", {})
        author_info = commit_info.get("author", {}) or {}
        structured_commits.append({
            "message": commit_info.get("message"),
            "author_name": author_info.get("name")
        })

    # 4️⃣ JSON 저장
    commit_json_path = os.path.join(repo_path, f"{owner}_{repo}_commit_metadata.json")
    safe_json_dump({
        "repository": f"{owner}/{repo}",
        "generated_at": datetime.utcnow().isoformat(),
        "total_commits": len(structured_commits),
        "commits": structured_commits
    }, commit_json_path)

    logger.info(f"커밋 메타데이터 저장 완료: {commit_json_path}")
    return repo_path

# ==============================
# 외부 인터페이스
# ==============================
def run_github_analysis(owner: str, repo: str, base_dir: Optional[str] = None) -> dict:
    """
    외부에서 호출용 함수
    return: 결과 JSON
    """
    request = RepoRequest(owner=owner, repo=repo, base_dir=base_dir)
    repo_path = collect_github_commits(request)
    return {
        "message": f"{owner}/{repo} 레포 클론 및 커밋 수집 완료",
        "repo_path": repo_path
    }
