import os
import subprocess
import requests
from urllib.parse import urlparse

GITHUB_API = "https://api.github.com"

def list_user_repos(username: str, per_page: int = 100):
    """List all public repos for a user (handles pagination)."""
    repos = []
    page = 1
    while True:
        url = f"{GITHUB_API}/users/{username}/repos"
        params = {
            "per_page": per_page,
            "page": page,
            "type": "owner",      # owner repos (public)
            "sort": "updated",
            "direction": "desc",
        }
        r = requests.get(url, params=params, timeout=30)
        r.raise_for_status()
        batch = r.json()
        if not batch:
            break
        repos.extend(batch)
        page += 1
    return repos

def safe_run(cmd, cwd=None):
    print(">", " ".join(cmd))
    subprocess.run(cmd, cwd=cwd, check=True)

def clone_or_update(repo_clone_url: str, base_dir: str, depth: int | None = 1):
    """
    Clone if not exists.
    If exists, do a safe update (fetch + reset to origin default branch).
    """
    repo_name = os.path.splitext(os.path.basename(urlparse(repo_clone_url).path))[0]
    repo_dir = os.path.join(base_dir, repo_name)

    if not os.path.exists(repo_dir):
        os.makedirs(base_dir, exist_ok=True)
        cmd = ["git", "clone"]
        if depth is not None:
            cmd += ["--depth", str(depth)]
        cmd += [repo_clone_url, repo_dir]
        safe_run(cmd)
        return

    # Update existing repo
    # Note: depth=1 clone이면 fetch 시에도 depth를 유지하려면 --depth / --deepen 옵션을 고려
    safe_run(["git", "fetch", "--all", "--prune"], cwd=repo_dir)

    # default branch 확인
    result = subprocess.check_output(
        ["git", "remote", "show", "origin"],
        cwd=repo_dir,
        text=True
    )
    default_branch = "main"
    for line in result.splitlines():
        if "HEAD branch:" in line:
            default_branch = line.split("HEAD branch:")[1].strip()
            break

    safe_run(["git", "checkout", default_branch], cwd=repo_dir)
    safe_run(["git", "reset", "--hard", f"origin/{default_branch}"], cwd=repo_dir)

def main():
    repo_url = "https://github.com/Teddysir/alkkagifront.git"
    out_dir = "./github_repos"
    depth = 1  # 최신만이면 1, 전체 히스토리면 None

    clone_or_update(repo_url, out_dir, depth=depth)

if __name__ == "__main__":
    main()
