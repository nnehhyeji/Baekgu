import os
import json
import subprocess
import requests
from datetime import datetime
from typing import Dict, List


def clone_repo_with_commits(
    owner: str,
    repo: str,
    base_dir: str
) -> str:
    """
    1) GitHub 레포 클론
    2) 커밋 메시지 전체 수집
    3) 커밋 메타데이터 JSON을 레포 최상단에 저장
    4) 로컬 레포 경로 반환
    """

    # ==============================
    # 1️⃣ 레포 clone
    # ==============================
    os.makedirs(base_dir, exist_ok=True)

    repo_url = f"https://github.com/{owner}/{repo}.git"
    repo_path = os.path.join(base_dir, repo)

    if not os.path.exists(repo_path):
        print(f"Cloning {repo_url}")
        subprocess.run(
            ["git", "clone", repo_url, repo_path],
            check=True
        )
    else:
        print(f"이미 존재함: {repo_path}")

    # ==============================
    # 2️⃣ GitHub 커밋 수집
    # ==============================
    all_commits: List[Dict] = []
    page = 1

    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "repo-analysis-bot"
    }

    while True:
        url = f"https://api.github.com/repos/{owner}/{repo}/commits"
        params = {
            "per_page": 100,
            "page": page
        }

        response = requests.get(url, headers=headers, params=params)
        response.raise_for_status()

        commits = response.json()
        if not commits:
            break

        all_commits.extend(commits)
        page += 1

    # ==============================
    # 3️⃣ 커밋 메타데이터 구조화
    # ==============================
    structured_commits = []

    for c in all_commits:
        commit_info = c.get("commit", {})
        author_info = commit_info.get("author", {}) or {}

        structured_commits.append({
            "message": commit_info.get("message"),
            "author_name": author_info.get("name")
        })

    # ==============================
    # 4️⃣ JSON 저장 (레포 최상단)
    # ==============================
    commit_json_path = os.path.join(
        repo_path,
        f"{owner}_{repo}_commit_metadata.json"
    )

    with open(commit_json_path, "w", encoding="utf-8") as f:
        json.dump(
            {
                "repository": f"{owner}/{repo}",
                "generated_at": datetime.utcnow().isoformat(),
                "total_commits": len(structured_commits),
                "commits": structured_commits
            },
            f,
            ensure_ascii=False,
            indent=2
        )

    print(f"커밋 메타데이터 저장 완료: {commit_json_path}")

    # ==============================
    # 5️⃣ 레포 경로 반환
    # ==============================
    return repo_path


OWNER = 'Teddysir'
REPO = 'LeicaKorea-Web'

BASE_DIR = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\github_crawl(repo+commit)" # 레포 저장 경로


repo_path = clone_repo_with_commits(
    owner=OWNER,
    repo=REPO,
    base_dir=BASE_DIR
)

print("레포 저장 경로:", repo_path)
