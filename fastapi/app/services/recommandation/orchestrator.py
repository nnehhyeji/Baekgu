import os
import json
import shutil
import stat
import httpx 
import traceback
from pathlib import Path
from fastapi import BackgroundTasks
from app.database import SessionLocal 
from app.models import SingleAnalysis, CoreFeature, CustomUserReport 
from app.services.single_analysis.single_analysis import run_github_single_analysis
from app.services.recommandation.user_identity import run_multi_repo_identity_analysis
from app.services.recommandation.multi_analysis import multi_analysis

BASE_REPO_DIR = os.getenv("GITHUB_REPO_BASE_DIR")
SPRING_API_URL = "http://localhost:8080/api/v1/ai/recommendations/callback"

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


# 0. Spring 알림 유틸리티 수정
async def notify_spring(report_id: int, progress: int, status: str, result: dict = None):
    """Spring의 AnalysisCallbackDto 구조에 정확히 맞춰서 보냅니다."""
    # 1. 기본 필드 구성 (Spring 필드명과 일치시킴)
    payload = {
        "reportId": report_id,
        "progress": progress,
        "buildStatus": status # FastAPI의 status를 buildStatus로 매핑
    }
    
    # 2. 결과 데이터가 있다면 payload에 합쳐서 평면 구조로 만듦
    if result:
        payload.update(result)

    try:
        async with httpx.AsyncClient() as client:
            # URL 확인: 컨트롤러의 @RequestMapping과 @PostMapping 경로 확인 필요
            # 예: http://localhost:8080/api/v1/reports/analysis/callback
            response = await client.post(SPRING_API_URL, json=payload, timeout=15.0)
            print(f"🚀 Spring Callback 응답 상태: {response.status_code}")
    except Exception as e:
        print(f"⚠️ Spring 알림 실패: {e}")

# ==========================
# 1. Orchestrator (상태 확인 및 작업 할당)
# ==========================
async def handle_analysis_orchestration(
    user_id: int,
    report_id: int, 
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
            user_id, report_id, owner_list, repo_list, user_input_list, access_token, missing_tasks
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
async def _analysis_pipeline_worker(user_id, report_id, owner_list, repo_list, user_input_list, access_token, missing_tasks):
    db = SessionLocal()
    repo_paths = [os.path.join(BASE_REPO_DIR, o, r) for o, r in zip(owner_list, repo_list)]
    try:
        # 1. 단일 분석 수행 (0~40%)
        if missing_tasks:
            total_missing = len(missing_tasks)
            for i, (owner, repo_name, user_input, position, framework) in enumerate(missing_tasks):
                run_github_single_analysis(
                    owner=owner, repo=repo_name, user_input=user_input, 
                    user_id=user_id, position=position, framework=framework, access_token=access_token
                )
                prog = int(((i + 1) / total_missing) * 40)
                await notify_spring(report_id, prog, "PROCESSING")
        else:
            await notify_spring(report_id, 40, "PROCESSING")

        # 2. 데이터 준비 (40~50%)
        analyses = []
        for o, r in zip(owner_list, repo_list):
            ana = db.query(SingleAnalysis).filter(SingleAnalysis.owner == o, SingleAnalysis.repo == r).first()
            if ana: analyses.append(ana)
        
        if not analyses:
            await notify_spring(report_id, 0, "FAILED")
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
        await notify_spring(report_id, 50, "PROCESSING")

        # 3. AI 통합 분석 수행 (50~95%)
        print(f"📊 [Worker] 다중 레포 통합 분석 시작...")
        user_identity_result = await run_multi_repo_identity_analysis(owner_list, repo_list, user_input_list)
        await notify_spring(report_id, 75, "PROCESSING")
        
        final_result = await multi_analysis(str(user_id), repo_data_prepared)
        await notify_spring(report_id, 95, "PROCESSING")

        # ✨ [핵심 수정 1] 데이터 형식 변환 (리스트 -> 문자열)
        target_roles_data = final_result.get('target_roles', [])
        target_roles_str = ", ".join(target_roles_data) if isinstance(target_roles_data, list) else str(target_roles_data)

        # 4. 최종 결과 빌드 (Spring 전송용)
        analysis_result_for_spring = {
            "targetRoles": target_roles_str,
            "coreSkills": json.dumps(final_result.get('core_skills', [])),
            "projectExperienceSummary": json.dumps(final_result.get('project_experience_summary', [])),
            "strengthKeywords": json.dumps(final_result.get('strength_keywords', [])),
            "collaborationSkills": json.dumps(final_result.get('collaboration_skills', [])),
            "userIdentity": user_identity_result,
            "analysisId1": analysis_ids[0] if len(analysis_ids) > 0 else None,
            "analysisId2": analysis_ids[1] if len(analysis_ids) > 1 else None,
            "analysisId3": analysis_ids[2] if len(analysis_ids) > 2 else None
        }

        # ✨ [핵심 수정 2] 기존 DB 데이터 업데이트 (중복 생성 방지)
        # Spring이 생성한 report_id로 기존 행을 찾습니다.
        report = db.query(CustomUserReport).filter(CustomUserReport.id == report_id).first()

        if report:
            # 기존 객체의 필드 값만 변경 (Update)
            report.progress = 100
            report.build_status = "COMPLETED"
            report.target_roles = target_roles_str
            report.core_skills = final_result.get('core_skills', [])
            report.project_experience_summary = final_result.get('project_experience_summary', [])
            report.strength_keywords = final_result.get('strength_keywords', [])
            report.collaboration_skills = final_result.get('collaboration_skills', [])
            report.user_identity = user_identity_result
            report.analysis_id_1 = analysis_ids[0] if len(analysis_ids) > 0 else None
            report.analysis_id_2 = analysis_ids[1] if len(analysis_ids) > 1 else None
            report.analysis_id_3 = analysis_ids[2] if len(analysis_ids) > 2 else None
            
            db.commit()
            print(f"💾 [Worker] 기존 리포트(ID: {report_id}) 업데이트 완료")
        else:
            # 혹시나 찾지 못했을 경우를 대비한 대체 로직 (Insert)
            new_multi = CustomUserReport(
                id=report_id, # ID 강제 지정
                user_id=user_id,
                progress=100,
                build_status="COMPLETED",
                target_roles=target_roles_str,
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
            print(f"💾 [Worker] 리포트 신규 생성 완료 (ID: {report_id})")

        # 6. Spring에게 최종 완료 보고 (100%)
        await notify_spring(report_id, 100, "COMPLETED", result=analysis_result_for_spring)
        print("✨ [Worker] 모든 프로세스 종료 및 Spring 보고 완료")

    except Exception as e:
        if db: db.rollback()
        await notify_spring(report_id, 0, "FAILED")
        print(f"❌ [Worker Error] 발생: {str(e)}")
        traceback.print_exc()
    finally:
        db.close()
        for path in repo_paths:
            safe_remove_repo(path)