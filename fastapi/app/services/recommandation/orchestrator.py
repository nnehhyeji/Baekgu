import os
import json
import shutil
import stat
import traceback
from pathlib import Path
from fastapi import BackgroundTasks
from app.database import SessionLocal 
from app.models import SingleAnalysis, CoreFeature, CustomUserReport 
from app.services.single_analysis.single_analysis import run_github_single_analysis
from app.services.recommandation.user_identity import run_multi_repo_identity_analysis
from app.services.recommandation.multi_analysis import multi_analysis

BASE_REPO_DIR = os.getenv("GITHUB_REPO_BASE_DIR")

def remove_readonly(func, path, excinfo):
    """윈도우 .git 파일 권한 거부 해결 핸들러"""
    os.chmod(path, stat.S_IWRITE)
    func(path)

def safe_remove_repo(repo_path: str):
    """레포지토리 삭제 후, 유저 폴더가 비었으면 유저 폴더까지 삭제"""
    try:
        if os.path.exists(repo_path):
            # 1. 레포지토리 폴더 삭제 (예: .../github/HTTP501/idk)
            shutil.rmtree(repo_path, onerror=remove_readonly)
            print(f"🗑️ 레포지토리 삭제 완료: {repo_path}")

            # 2. 부모 폴더(유저 폴더) 확인 (예: .../github/HTTP501)
            parent_dir = os.path.dirname(repo_path)
            
            # 부모 폴더가 존재하고, 안에 아무것도 없다면(비어있다면) 삭제
            if os.path.exists(parent_dir) and not os.listdir(parent_dir):
                os.rmdir(parent_dir)
                print(f"🧹 비어있는 유저 폴더 정리 완료: {parent_dir}")
                
    except Exception as e:
        print(f"⚠️ 파일 정리 중 오류 발생: {e}")

# ==========================
# 1. Orchestrator (상태 확인 및 작업 할당)
# ==========================
async def handle_analysis_orchestration(
    user_id: int,
    owner_list: list, 
    repo_list: list, 
    user_input_list: list,
    position_list: list, 
    framework_list: list,
    access_token: str,
    background_tasks: BackgroundTasks
):
    db = SessionLocal()
    try:
        missing_tasks = []
        # 1. 상태 확인 (DB 조회) - zip에 신규 리스트 2종 추가
        for owner, repo, user_input, position, framework in zip(
            owner_list, repo_list, user_input_list, position_list, framework_list
        ):
            existing = db.query(SingleAnalysis).filter(
                SingleAnalysis.owner == owner,
                SingleAnalysis.repo == repo
            ).first()

            if not existing:                
                missing_tasks.append((owner, repo, user_input, position, framework))

        # 2. 백그라운드 워커 호출 (인자 전달 순서 확인)
        background_tasks.add_task(
            _analysis_pipeline_worker, 
            user_id, owner_list, repo_list, user_input_list, position_list, framework_list, access_token, missing_tasks
        )

        status_msg = f"{len(missing_tasks)}개의 신규 레포 분석 및 리포트 생성을 시작합니다." if missing_tasks else "기존 분석 데이터를 기반으로 리포트 생성을 시작합니다."
        
        return {
            "status": "processing",
            "message": status_msg
        }
    finally:
        db.close()

# ==========================
# 2. Worker (실제 분석 수행)
# ==========================
async def _analysis_pipeline_worker(user_id, owner_list, repo_list, user_input_list, position_list, framework_list, access_token, missing_tasks):
    db = SessionLocal()
    repo_paths = [os.path.join(BASE_REPO_DIR, o, r) for o, r in zip(owner_list, repo_list)]
    try:
        # 1. 누락된 단일 분석 수행
        # 이제 missing_tasks는 5개의 요소를 가진 튜플입니다.
        for owner, repo_name, user_input, position, framework in missing_tasks:
            print(f"📡 [Worker] 분석 시작: {owner}/{repo_name} ({position}/{framework})")
            
            # ✅ 수정: run_github_single_analysis 내부에서 자동 클론 로직이 동작하므로 
            # 별도의 run_github_analysis 호출 없이 바로 실행하고 인자를 전달합니다.
            run_github_single_analysis(
                owner=owner, 
                repo=repo_name, 
                user_input=user_input, 
                user_id=user_id,
                position=position,                
                framework=framework,
                access_token=access_token
            )
            print(f"✅ [Worker] 단일 분석 완료: {owner}/{repo_name}")

        # 2. 최종 분석 대상 프로젝트 데이터 준비 (DB에서 다시 읽기)
        analyses = []
        for o, r in zip(owner_list, repo_list): # 전체 리스트 순회
            ana = db.query(SingleAnalysis).filter(
                SingleAnalysis.owner == o,
                SingleAnalysis.repo == r
            ).first()
            if ana:
                analyses.append(ana)
        
        if not analyses:
            print("❌ [Worker] 분석할 수 있는 데이터가 DB에 없습니다.")
            return

        analysis_ids = [a.id for a in analyses]
        repo_data_prepared = {}
        for i, ana in enumerate(analyses, 1):
            repo_data_prepared[f"repo{i}"] = {
                "project_subject": ana.project_subject,
                "frameworks": ana.frameworks,
                "core_features": [
                    {
                        "feature_name": f.feature_name,
                        "feature_description": f.feature_description,
                        "implementation_method": f.implementation_method,
                        "job_value": f.job_value
                    } for f in ana.features
                ]
            }

        # 3. AI 통합 분석 수행
        print(f"📊 [Worker] 다중 레포 통합 분석 시작...")
        user_identity_result = await run_multi_repo_identity_analysis(owner_list, repo_list, user_input_list)
        final_result = await multi_analysis(str(user_id), repo_data_prepared)

        # 4. CustomUserReport 저장
        new_multi = CustomUserReport(
            user_id=user_id,
            target_roles=final_result.get('target_roles'),
            core_skills=final_result.get('core_skills', []),
            project_experience_summary=final_result.get('project_experience_summary', []),
            strength_keywords=final_result.get('strength_keywords', []),
            collaboration_skills=final_result.get('collaboration_skills', []),
            user_identity=user_identity_result, 
            analysis_id_1=analysis_ids[0] if len(analysis_ids) > 0 else None,
            analysis_id_2=analysis_ids[1] if len(analysis_ids) > 1 else None,
            analysis_id_3=analysis_ids[2] if len(analysis_ids) > 2 else None
        )

        db.add(new_multi)
        db.commit()
        print("✨ [Worker] 모든 프로세스 종료 및 리포트 저장 완료")

    except Exception as e:
        db.rollback()
        print(f"❌ [Worker Error] 발생: {str(e)}")
        traceback.print_exc()
    finally:
        db.close()
        for path in repo_paths:
                    safe_remove_repo(path)