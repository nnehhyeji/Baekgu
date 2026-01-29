import os
import json
from dotenv import load_dotenv
from openai import OpenAI
import traceback
from pydantic import BaseModel
from typing import Optional
from app.services.github.github_clone import collect_github_commits
from app.services.single_analysis.single_analysis_method import (
    collect_spring_backend_files,
    collect_fastapi_django_backend_files,
    collect_frontend_files,
    summarize_file_with_llm,
    split_into_batches,
    summarize_batch_semantic,
    analyze_project_from_batches,
    analyze_commit_style,
    detect_react_language,
    detect_vue_language,
    collect_ai_files,
    collect_frontend_react_files,
    collect_frontend_vue_files,
)
from app.database import SessionLocal
from app.models import SingleAnalysis, CoreFeature

# ==========================
# 환경 변수 로딩
# ==========================

BASE_REPO_DIR = os.getenv("GITHUB_REPO_BASE_DIR")
BASE_OUTPUT_DIR = os.getenv("ANALYSIS_OUTPUT_DIR")

# ==========================
# OpenAI Client
# ==========================
client = OpenAI(
    api_key=os.getenv("GMS_API_KEY"),
    base_url=os.getenv("GMS_GPT_BASE_URL")
)

class RepoRequest(BaseModel):
    owner: str
    repo: str
    access_token: str
    base_dir: Optional[str] = None

# ==========================
# Service Entry Point
# ==========================
def run_github_single_analysis(owner, repo, user_input, user_id, position, access_token, framework=None) -> int:
    """
    GitHub 단일 레포 분석 서비스 - 분석 완료 후 DB 자동 저장
    """
    db = SessionLocal()
    try:
        repo_root = os.path.join(BASE_REPO_DIR, owner, repo)

        if not os.path.exists(repo_root) or not os.path.exists(os.path.join(repo_root, ".git")):
            print(f"📦 [0/5] 레포지토리를 찾을 수 없음. 수집 시작: {owner}/{repo}")
            # RepoRequest 객체 생성 (제공해주신 pydantic 모델 활용)
            req = RepoRequest(owner=owner, repo=repo, access_token=access_token, base_dir=BASE_REPO_DIR)
            # 클론 및 커밋 수집 실행
            repo_root = collect_github_commits(req)
        else:
            print(f"✅ [0/5] 로컬 레포지토리 확인됨: {repo_root}")        
       

        # 1️⃣ 파일 수집
        db = SessionLocal()

        # 1️⃣ 포지션/프레임워크별 파일 수집 (null 대응 로직)
        language = "Unknown"
        selected_files = []

        # --- [BACKEND] ---
        if position == 'backend':
            if framework == 'spring':
                language = "Java"
                selected_files = collect_spring_backend_files(repo_root=repo_root)
            elif framework in ['fastapi', 'django']:
                language = 'Python'
                selected_files = collect_fastapi_django_backend_files(repo_root=repo_root)
            else:
                # 💡 framework가 null이거나 알 수 없는 경우: 포괄적 백엔드 수집
                language = "Backend Mixed"
                # FastAPI/Django 수집기가 .py 위주이므로 이를 기본으로 사용하거나 
                # 별도의 일반 백엔드 수집 로직을 호출합니다.
                selected_files = collect_fastapi_django_backend_files(repo_root=repo_root)

        # --- [FRONTEND] ---
        elif position == 'frontend':
            if framework == 'react':
                language = detect_react_language(repo_root=repo_root)
                selected_files = collect_frontend_react_files(repo_root=repo_root)
            elif framework == 'vue':
                language = detect_vue_language(repo_root=repo_root)
                selected_files = collect_frontend_vue_files(repo_root=repo_root)
            else:
                # 💡 framework가 null일 때: 가장 범용적인 프론트엔드 수집기 사용
                language = "Frontend Mixed"
                selected_files = collect_frontend_files(repo_root=repo_root)

        # --- [AI] ---
        elif position == 'ai':
            language = 'Python'
            selected_files = collect_ai_files(repo_root=repo_root)

        # --- [기타/미정] ---
        else:
            # 포지션조차 모를 경우 README 등 최소한의 파일만이라도 수집
            selected_files = collect_frontend_files(repo_root=repo_root)

        if not selected_files:
            raise ValueError(f"분석할 파일을 수집하지 못했습니다. (Position: {position}, Framework: {framework})")
        print(f"📂 [2/5] 파일 수집 완료 ({len(selected_files)}개)")

        # 2️⃣ 개별 파일 요약
        summaries = []
        for f in selected_files:
            try:
                summaries.append(
                    summarize_file_with_llm(
                        path=f["path"],
                        content=f["content"],
                        client=client,
                        user_input=user_input
                    )
                )
            except Exception as e:
                print(f"⚠️ 파일 분석 건너뜜 ({f['path']}): {str(e)}")
                continue 

        # 3️⃣ 배치 및 세만틱 요약
        batches = split_into_batches(summaries, batch_size=10)
        batch_semantic_summaries = []
        for idx, batch in enumerate(batches, start=1):
            try:
                semantic = summarize_batch_semantic(
                    {"batch_id": idx, "files_count": len(batch), "summaries": batch},
                    client=client
                )            
                batch_semantic_summaries.append(semantic)
            except Exception as e:
                print(f"⚠️ 배치 {idx} 요약 실패: {str(e)}")
        print(f"🧠 [3/5] 배치 요약 완료")

        # 4️⃣ 최종 분석 결과 취합
        final_result = analyze_project_from_batches(
            batch_semantic_summaries=batch_semantic_summaries,
            client=client,
            repo_analysis_id=f"{owner}_{repo}"
        )
        
        final_result.update({
            "language": language,
            "position": position,
            "framework": framework
        })

        # 5️⃣ 커밋 스타일 분석
        commit_path = os.path.join(repo_root, f"{owner}_{repo}_commit_metadata.json")
        if os.path.exists(commit_path):
            try:
                with open(commit_path, encoding="utf-8") as f:
                    commit_metadata = json.load(f)
                final_result["collaboration_style"] = analyze_commit_style(
                    commit_metadata=commit_metadata,
                    client=client
                )
                print(f"📈 [4/5] 커밋 스타일 분석 완료")
            except Exception as e:
                print(f"⚠️ 커밋 분석 실패: {str(e)}")

        # 6️⃣ DB 저장 (여기가 핵심!)
        print(f"💾 [5/5] DB 저장 시작: {owner}/{repo}")
        
        new_analysis = SingleAnalysis(
            user_id=user_id,
            project_subject=final_result.get("project_subject", "주제 미정"),
            frameworks=final_result.get("frameworks", []), 
            improvement_suggestions=final_result.get("improvement_suggestions", []),
            collaboration_style=final_result.get("collaboration_style", {}),
            owner=owner,
            repo=repo,
            language=language
        )
        
        db.add(new_analysis)
        db.flush() # ID 생성을 위해 flush

        core_features_list = final_result.get("core_features", [])
        for feat in core_features_list:
            db.add(CoreFeature(
                analysis_id=new_analysis.id,
                feature_name=feat.get("feature_name"),
                feature_description=feat.get("feature_description"),
                implementation_method=feat.get("implementation_method"),
                job_value=feat.get("job_value")
            ))
        
        db.commit()
        print(f"✅ 분석 및 DB 저장 완료! (ID: {new_analysis.id})")
        return new_analysis.id # 성공 시 생성된 ID 반환
    
    except Exception as e:
        db.rollback()
        print(f"\n❌ [ERROR] {owner}/{repo} 분석 중 오류 발생")
        traceback.print_exc()
        return None
    finally:
        db.close()
        print(f"🏁 분석 프로세스 종료")