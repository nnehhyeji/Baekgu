import os
import json
import shutil
import stat
import httpx 
import traceback
from loguru import logger
from pathlib import Path
from fastapi import BackgroundTasks, HTTPException
from app.database import SessionLocal 
from app.models import SingleAnalysis, CustomUserReport, JobPosting
from app.services.single_analysis.single_analysis import run_github_single_analysis
from app.services.recommandation.user_identity import run_multi_repo_identity_analysis
from app.services.recommandation.multi_analysis import multi_analysis
from app.services.ocr.ocr_service import process_portfolio_file
from app.services.job_fit.job_fit_service import evaluate_fit_score
from starlette.concurrency import run_in_threadpool

BASE_REPO_DIR = os.getenv("GITHUB_REPO_BASE_DIR")
SPRING_API_URL = os.getenv("SPRING_API_URL", "http://baekgu-backend:8080/api/v1/ai/recommendations/callback")
# SPRING_API_URL = "http://localhost:8080/api/v1/ai/recommendations/callback"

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
        logger.warning(f"⚠️ 파일 정리 중 오류 발생: {e}")

def run_batch_scoring(report_id: int, posting_ids: list):
    """
    [동기 함수] 별도 스레드에서 점수 계산을 일괄 수행
    (메인 이벤트 루프 블로킹 방지 목적)
    """
    # 스레드별 독립 세션 생성
    db = SessionLocal()
    success_count = 0
    total = len(posting_ids)
    
    try:
        logger.info(f"🔄 [Scoring Worker] {total}개 공고 점수 계산 백그라운드 작업 시작...")
        for idx, p_id in enumerate(posting_ids):
            try:
                # 개별 건 처리 (내부 commit 포함)
                evaluate_fit_score(db, report_id, p_id)
                success_count += 1
            except Exception as e:
                db.rollback()
                # 과도한 로그 방지를 위해 10개 단위 혹은 에러시에만 출력 등을 고려할 수 있음
                logger.warning(f"⚠️ [Scoring] {idx}번째 공고 {p_id} 실패: {e}")
                continue
                
        logger.info(f"✅ [Scoring Worker] 배치 작업 완료: {success_count}/{total} 성공")
    except Exception as e:
        logger.error(f"❌ [Scoring Worker] 치명적 오류: {e}")
    finally:
        db.close()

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
    background_tasks: BackgroundTasks,
    portfolio_path: str = None
):
    db = SessionLocal()
    try:
        missing_tasks = []
        # 1. 상태 확인 (DB 조회) - zip에 신규 리스트 2종 추가
        for owner, repo, user_input, position, framework in zip(
            owner_list, repo_list, user_input_list, position_list, framework_list
        ):        
            # 1차적으로 owner, repo만으로 조회
            existing = db.query(SingleAnalysis).filter(
                SingleAnalysis.owner == owner,
                SingleAnalysis.repo == repo,
                SingleAnalysis.user_id == user_id
            ).first()

            is_reanalysis_needed = False

            # 2차 검증: 만약 데이터가 있다면, 포지션과 언어가 매칭되는지 확인
            if existing:
                saved_lang = (existing.language or "").lower()
                req_position = (position or "").lower()                
                
                # [Backend]
                # - Spring -> Java
                # - FastAPI/Django/AI -> Python
                # - 그 외 -> Backend Mixed
                is_backend_lang = saved_lang in ['java', 'python', 'backend mixed']
                
                # [Frontend]
                # - React/Vue -> TypeScript or JavaScript
                # - 그 외 -> Frontend Mixed
                is_frontend_lang = saved_lang in ['javascript', 'typescript', 'frontend mixed']
                
                # 상황: DB엔 'Java'(백엔드)로 저장됨, 요청은 'frontend'. => 재분석 필요
                if req_position == 'backend' and not is_backend_lang:
                    is_reanalysis_needed = True
                elif req_position == 'frontend' and not is_frontend_lang:
                    is_reanalysis_needed = True
                elif req_position == 'ai':
                    # AI는 Python이어야 함 (Backend Mixed나 Java는 안 됨)
                    if saved_lang != 'python':
                         is_reanalysis_needed = True
            
            # 데이터가 없거나, 포지션-언어 불일치 시 재분석 대상 추가
            if not existing or is_reanalysis_needed:                
                missing_tasks.append((owner, repo, user_input, position, framework))

        # 2. 백그라운드 워커 호출 (인자 전달 순서 확인)
        background_tasks.add_task(
            _analysis_pipeline_worker, 
            user_id, report_id, owner_list, repo_list, user_input_list, access_token, position_list, missing_tasks, portfolio_path
        )

        status_msg = f"{len(missing_tasks)}개의 신규 레포 분석 및 리포트 생성을 시작합니다." if missing_tasks else "기존 분석 데이터를 기반으로 리포트 생성을 시작합니다."
        
        return {
            "status": "PROCESSING",
            "message": status_msg
        }
    finally:
        db.close()
        
# ==========================
# 2. Worker (실제 분석 수행)
# ==========================
async def _analysis_pipeline_worker(
    user_id, report_id, owner_list, repo_list, user_input_list, 
    access_token, position_list, missing_tasks, portfolio_path
):
    db = SessionLocal()
    repo_paths = [os.path.join(BASE_REPO_DIR, o, r) for o, r in zip(owner_list, repo_list)]
    portfolio_data_str = "(제공되지 않음)"

    try:
        # [Step 1] Github 레포지토리 단일 분석
        if missing_tasks:
            total_missing = len(missing_tasks)
            for i, (owner, repo_name, user_input, position, framework) in enumerate(missing_tasks):
                await run_github_single_analysis(
                    owner=owner, repo=repo_name, user_input=user_input, 
                    user_id=user_id, position=position, framework=framework, access_token=access_token
                )
                prog = int(((i + 1) / total_missing) * 40)
                await notify_spring(report_id, prog, "PROCESSING")
        else:
            await notify_spring(report_id, 40, "PROCESSING")

        # [Step 2] 포트폴리오 OCR
        if portfolio_path and os.path.exists(portfolio_path):
            logger.info(f"📄 [Worker] 포트폴리오 분석 시도: {portfolio_path}")
            await notify_spring(report_id, 45, "PROCESSING")
            try:
                portfolio_json = await process_portfolio_file(portfolio_path)
                if "error" not in portfolio_json:
                    portfolio_data_str = json.dumps(portfolio_json, ensure_ascii=False, indent=2)
            except Exception as e:
                logger.warning(f"❌ 포트폴리오 에러(무시): {e}")
        
        await notify_spring(report_id, 60, "PROCESSING")


        # [Step 3] Github 데이터 로드
        repo_data_prepared = {}
        analysis_ids = []
        valid_position_list = []
        
        repo_idx = 1
        for o, r, pos in zip(owner_list, repo_list, position_list):
            ana = db.query(SingleAnalysis).filter(SingleAnalysis.owner == o, SingleAnalysis.repo == r).first()
            if ana:
                analysis_ids.append(ana.id)
                valid_position_list.append(pos)
                repo_data_prepared[f"repo{repo_idx}"] = {
                    "project_subject": ana.project_subject,
                    "frameworks": ana.frameworks,
                    "improvement_suggestions": ana.improvement_suggestions,
                    "collaboration_style": ana.collaboration_style,
                    "core_features": [
                        {
                            "feature_name": f.feature_name, 
                            "feature_description": f.feature_description,
                            "implementation_method": f.implementation_method,
                            "job_value": f.job_value
                        } for f in ana.features
                    ]
                }
                repo_idx += 1
        
        if not analysis_ids and portfolio_data_str == "(제공되지 않음)":
            await notify_spring(report_id, 0, "FAILED")
            return

        # [Step 4] AI 통합 분석
        logger.info(f"📊 [Worker] 통합 분석 시작...")
        user_identity_result = await run_multi_repo_identity_analysis(owner_list, repo_list, user_input_list, position_list)
        await notify_spring(report_id, 80, "PROCESSING")
        
        final_result = await multi_analysis(
            user_id=str(user_id), 
            repo_data=repo_data_prepared, 
            position_list=valid_position_list,
            portfolio_data=portfolio_data_str
        )
        await notify_spring(report_id, 95, "PROCESSING")

        # ---------------------------------------------------
        # [Step 5] 결과 저장 
        # ---------------------------------------------------
        report = db.query(CustomUserReport).filter(CustomUserReport.id == report_id).first()

        if report:
            target_roles_data = final_result.get('target_roles', [])
            target_roles_str = ", ".join(target_roles_data) if isinstance(target_roles_data, list) else str(target_roles_data)
            
            # 입력받은 user_id로 리포트 소유자 강제 동기화
            if report.user_id != user_id:
                logger.warning(f"⚠️ [Worker] 리포트 User ID 불일치 수정: {report.user_id} -> {user_id}")
                report.user_id = user_id
            
            report.progress = 95
            report.build_status = "PROCESSING" 
            report.target_roles = target_roles_str
            # JSON 컬럼 이중 인코딩 방지: 문자열로 오면 파싱해서 저장
            def parse_if_string(data):
                if isinstance(data, str):
                    try:
                        # 문자열 자체가 JSON 형태라면 파싱 ("['a']" -> ['a'])
                        return json.loads(data)
                    except:
                        return []
                return data if data else []

            report.core_skills = parse_if_string(final_result.get('core_skills', []))
            report.project_experience_summary = parse_if_string(final_result.get('project_experience_summary', []))
            report.strength_keywords = parse_if_string(final_result.get('strength_keywords', []))
            report.collaboration_skills = parse_if_string(final_result.get('collaboration_skills', []))
            report.user_identity = user_identity_result
            
            # 분석 ID 업데이트 (0 -> 실제 ID)
            if len(analysis_ids) > 0: report.analysis_id_1 = analysis_ids[0]
            if len(analysis_ids) > 1: report.analysis_id_2 = analysis_ids[1]
            if len(analysis_ids) > 2: report.analysis_id_3 = analysis_ids[2]
            
            db.commit() 
            db.refresh(report) #
            logger.info(f"💾 [Worker] 리포트 결과 저장 완료 (ID: {report_id})")
        else:
            # 리포트가 없으면 에러를 띄워서 로그에 남겨야 함 
            raise Exception(f"리포트 ID {report_id}를 DB에서 찾을 수 없습니다. Orchestrator 저장 실패 의심.")

        # ---------------------------------------------------
        # [Step 6] 모든 채용 공고 Fit Score 계산
        # ---------------------------------------------------
        logger.info(f"🎯 [Worker] 점수 계산 시작 (Report ID: {report_id})")
        
        # 전체 공고 ID 가져오기
        posting_ids = [p[0] for p in db.query(JobPosting.id).all()]
        total_postings = len(posting_ids)
        
        if total_postings > 0:            
            # FastAPI의 비동기 이벤트 루프가 블로킹되지 않도록 처리
            await run_in_threadpool(run_batch_scoring, report_id, posting_ids)
        
        # ---------------------------------------------------
        # [Step 7] 최종 완료 처리
        # ---------------------------------------------------
        report.progress = 100
        report.build_status = "COMPLETED"
        db.commit() 

        analysis_result_for_spring = {
            "targetRoles": target_roles_str,
            "coreSkills": report.core_skills,
            "userIdentity": user_identity_result,
            "analysisId1": report.analysis_id_1,
            "analysisId2": report.analysis_id_2 if report.analysis_id_2 else None,
            "analysisId3": report.analysis_id_3 if report.analysis_id_3 else None,
        }
        await notify_spring(report_id, 100, "COMPLETED", result=analysis_result_for_spring)
        logger.info("✨ [Worker] 모든 프로세스 정상 종료")

    except Exception as e:
        if db: db.rollback()
        logger.error(f"❌ [Worker Error] 발생: {str(e)}")
        traceback.print_exc()
        await notify_spring(report_id, 0, "FAILED")
    finally:
        db.close()
        # Github 레포지토리 정리
        for path in repo_paths:
            safe_remove_repo(path)
        # 포트폴리오 파일 정리
        if portfolio_path and os.path.exists(portfolio_path):
            try:
                os.remove(portfolio_path)
                logger.info(f"🗑️ [Worker] 임시 포트폴리오 파일 삭제 완료: {portfolio_path}")
            except Exception as e:
                logger.warning(f"⚠️ [Worker] 포트폴리오 파일 삭제 실패: {e}")
