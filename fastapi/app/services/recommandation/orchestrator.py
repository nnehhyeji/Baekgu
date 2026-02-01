import os
import json
import shutil
import stat
import httpx 
import traceback
from pathlib import Path
from fastapi import BackgroundTasks, HTTPException
from app.database import SessionLocal 
from app.models import SingleAnalysis, CustomUserReport, JobPosting
from app.services.single_analysis.single_analysis import run_github_single_analysis
from app.services.recommandation.user_identity import run_multi_repo_identity_analysis
from app.services.recommandation.multi_analysis import multi_analysis
from app.services.ocr.ocr_service import process_portfolio_file
from app.services.job_fit.job_fit_service import evaluate_fit_score

BASE_REPO_DIR = os.getenv("GITHUB_REPO_BASE_DIR")
SPRING_API_URL = "http://localhost:8080/api/v1/ai/recommendations/callback"

def remove_readonly(func, path, excinfo):
    os.chmod(path, stat.S_IWRITE)
    func(path)

def safe_remove_repo(repo_path: str):
    try:
        if os.path.exists(repo_path):
            shutil.rmtree(repo_path, onerror=remove_readonly)
            # 부모 폴더가 비었으면 삭제
            parent_dir = os.path.dirname(repo_path)
            if os.path.exists(parent_dir) and not os.listdir(parent_dir):
                os.rmdir(parent_dir)
    except Exception as e:
        print(f"⚠️ 파일 정리 중 오류 발생: {e}")

async def notify_spring(report_id: int, progress: int, status: str, result: dict = None):
    payload = {
        "reportId": report_id,
        "progress": progress,
        "buildStatus": status
    }
    if result:
        payload.update(result)

    try:
        async with httpx.AsyncClient() as client:
            # Spring 서버가 꺼져있어도 FastAPI 로직에 영향을 주지 않도록 예외처리됨
            await client.post(SPRING_API_URL, json=payload, timeout=5.0)
    except Exception:
        pass # Spring 연결 실패는 로그를 너무 많이 남기지 않도록 pass 처리

# ==========================
# 1. Orchestrator (리포트 선 생성 및 작업 할당)
# ==========================
async def handle_analysis_orchestration(
    user_id: int,
    report_id: int, # (주의) 이 값은 사용되지 않고 내부에서 새로 생성된 ID를 사용함
    owner_list: list, 
    repo_list: list, 
    user_input_list: list,
    position_list: list, 
    framework_list: list,
    access_token: str,
    background_tasks: BackgroundTasks,
    portfolio_path: str = None
):
    db = SessionLocal()
    try:
        # 1. [중요] 리포트 껍데기(번호표) 먼저 생성
        # analysis_id_1=0 은 NOT NULL 제약을 피하기 위한 임시값입니다.
        # 만약 DB에 외래키 제약조건이 있다면 0번 ID가 single_analysis 테이블에 있어야 합니다.
        new_report = CustomUserReport(
            user_id=user_id, 
            build_status="PROCESSING", 
            progress=0, 
            analysis_id_1=0,
            user_identity="분석 중입니다..."
        )
        db.add(new_report)
        db.commit()      # 여기서 DB에 확실히 저장됨
        db.refresh(new_report) # 생성된 ID 가져오기
        
        real_report_id = new_report.id
        print(f"🆕 리포트 생성 완료 (ID: {real_report_id}) - 분석 시작")

        missing_tasks = []
        for owner, repo, user_input, position, framework in zip(
            owner_list, repo_list, user_input_list, position_list, framework_list
        ):
            existing = db.query(SingleAnalysis).filter(
                SingleAnalysis.owner == owner,
                SingleAnalysis.repo == repo
            ).first()

            if not existing:                
                missing_tasks.append((owner, repo, user_input, position, framework))

        # 2. 백그라운드 워커 호출 (생성된 real_report_id 전달)
        background_tasks.add_task(
            _analysis_pipeline_worker, 
            user_id, real_report_id, owner_list, repo_list, user_input_list, access_token, missing_tasks, portfolio_path
        )

        status_msg = f"{len(missing_tasks)}개의 신규 분석 시작" if missing_tasks else "기존 데이터 기반 분석 시작"
        
        return {
            "status": "processing",
            "report_id": real_report_id, # 클라이언트에게 진짜 ID 반환
            "message": status_msg
        }
    except Exception as e:
        print(f"❌ Orchestrator 에러: {e}")
        # 리포트 생성 자체가 실패했다면 클라이언트에게 에러를 알려야 함
        raise HTTPException(status_code=500, detail=f"리포트 생성 실패: {str(e)}")
    finally:
        db.close()

# ==========================
# 2. Worker (실제 분석 수행)
# ==========================
async def _analysis_pipeline_worker(
    user_id, report_id, owner_list, repo_list, user_input_list, 
    access_token, missing_tasks, portfolio_path
):
    db = SessionLocal()
    repo_paths = [os.path.join(BASE_REPO_DIR, o, r) for o, r in zip(owner_list, repo_list)]
    portfolio_data_str = "(제공되지 않음)"

    try:
        # [Step 1] Github 레포지토리 단일 분석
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

        # [Step 2] 포트폴리오 OCR
        if portfolio_path and os.path.exists(portfolio_path):
            print(f"📄 [Worker] 포트폴리오 분석 시도: {portfolio_path}")
            await notify_spring(report_id, 45, "PROCESSING")
            try:
                portfolio_json = await process_portfolio_file(portfolio_path)
                if "error" not in portfolio_json:
                    portfolio_data_str = json.dumps(portfolio_json, ensure_ascii=False, indent=2)
            except Exception as e:
                print(f"❌ 포트폴리오 에러(무시): {e}")
            finally:
                try:
                    if os.path.exists(portfolio_path): os.remove(portfolio_path)
                except: pass
        
        await notify_spring(report_id, 60, "PROCESSING")

        # [Step 3] Github 데이터 로드
        analyses = []
        for o, r in zip(owner_list, repo_list):
            ana = db.query(SingleAnalysis).filter(SingleAnalysis.owner == o, SingleAnalysis.repo == r).first()
            if ana: analyses.append(ana)
        
        if not analyses and portfolio_data_str == "(제공되지 않음)":
            await notify_spring(report_id, 0, "FAILED")
            return

        analysis_ids = [a.id for a in analyses]
        repo_data_prepared = {}
        for i, ana in enumerate(analyses, 1):
            repo_data_prepared[f"repo{i}"] = {
                "project_subject": ana.project_subject,
                "frameworks": ana.frameworks,
                "core_features": [{"feature_name": f.feature_name, "feature_description": f.feature_description} for f in ana.features]
            }

        # [Step 4] AI 통합 분석
        print(f"📊 [Worker] 통합 분석 시작...")
        user_identity_result = await run_multi_repo_identity_analysis(owner_list, repo_list, user_input_list)
        await notify_spring(report_id, 80, "PROCESSING")
        
        final_result = await multi_analysis(
            user_id=str(user_id), 
            repo_data=repo_data_prepared, 
            portfolio_data=portfolio_data_str 
        )
        await notify_spring(report_id, 95, "PROCESSING")

        # ---------------------------------------------------
        # [Step 5] 결과 저장 (중간 확정) - 여기가 제일 중요!
        # ---------------------------------------------------
        report = db.query(CustomUserReport).filter(CustomUserReport.id == report_id).first()

        if report:
            target_roles_data = final_result.get('target_roles', [])
            target_roles_str = ", ".join(target_roles_data) if isinstance(target_roles_data, list) else str(target_roles_data)

            report.progress = 95
            report.build_status = "SCORING" # 상태 변경
            report.target_roles = target_roles_str
            report.core_skills = json.dumps(final_result.get('core_skills', []))
            report.project_experience_summary = json.dumps(final_result.get('project_experience_summary', []))
            report.strength_keywords = json.dumps(final_result.get('strength_keywords', []))
            report.collaboration_skills = json.dumps(final_result.get('collaboration_skills', []))
            report.user_identity = user_identity_result
            
            # 분석 ID 업데이트 (0 -> 실제 ID)
            if len(analysis_ids) > 0: report.analysis_id_1 = analysis_ids[0]
            if len(analysis_ids) > 1: report.analysis_id_2 = analysis_ids[1]
            if len(analysis_ids) > 2: report.analysis_id_3 = analysis_ids[2]
            
            db.commit() # 👈 [핵심] 여기서 커밋해야 Step 6에서 읽을 수 있음
            db.refresh(report) # 최신 상태 반영
            print(f"💾 [Worker] 리포트 결과 저장 완료 (ID: {report_id})")
        else:
            # 리포트가 없으면 에러를 띄워서 로그에 남겨야 함 (pass 금지)
            raise Exception(f"리포트 ID {report_id}를 DB에서 찾을 수 없습니다. Orchestrator 저장 실패 의심.")

        # ---------------------------------------------------
        # [Step 6] 모든 채용 공고 Fit Score 계산
        # ---------------------------------------------------
        print(f"🎯 [Worker] 점수 계산 시작 (Report ID: {report_id})")
        
        # 전체 공고 ID 가져오기
        posting_ids = db.query(JobPosting.id).all()
        total_postings = len(posting_ids)
        
        if total_postings > 0:
            for idx, (p_id,) in enumerate(posting_ids):
                try:
                    # report_id가 확실히 DB에 있으므로 404 안 남
                    evaluate_fit_score(db, report_id, p_id) 
                except Exception as e:
                    # 개별 공고 에러는 무시하고 진행
                    continue
            
            # (옵션) evaluate_fit_score가 내부 커밋을 안 한다면 여기서 한 번 더 커밋
            # db.commit() 
            print(f"✅ [Scoring] {total_postings}개 공고 점수 계산 완료")
        
        # ---------------------------------------------------
        # [Step 7] 최종 완료 처리
        # ---------------------------------------------------
        report.progress = 100
        report.build_status = "COMPLETED"
        db.commit() # 최종 상태 저장

        analysis_result_for_spring = {
            "targetRoles": target_roles_str,
            "coreSkills": report.core_skills,
            "userIdentity": user_identity_result,
            "analysisId1": report.analysis_id_1
        }
        await notify_spring(report_id, 100, "COMPLETED", result=analysis_result_for_spring)
        print("✨ [Worker] 모든 프로세스 정상 종료")

    except Exception as e:
        if db: db.rollback()
        print(f"❌ [Worker Error] 발생: {str(e)}")
        traceback.print_exc()
        await notify_spring(report_id, 0, "FAILED")
    finally:
        db.close()
        for path in repo_paths:
            safe_remove_repo(path)