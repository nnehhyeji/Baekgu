import os
import json
import shutil
import stat
import httpx 
import traceback
from pathlib import Path
from fastapi import BackgroundTasks
from app.database import SessionLocal 
from app.models import SingleAnalysis, CustomUserReport, JobPosting
from app.services.single_analysis.single_analysis import run_github_single_analysis
from app.services.recommandation.user_identity import run_multi_repo_identity_analysis
from app.services.recommandation.multi_analysis import multi_analysis
from app.services.ocr.ocr_service import process_portfolio_file
from app.services.job_fit.job_fit_service import evaluate_fit_score

BASE_REPO_DIR = os.getenv("GITHUB_REPO_BASE_DIR")
SPRING_API_URL = "http://baekgu-backend:8080/api/v1/ai/recommendations/callback"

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
            existing = db.query(SingleAnalysis).filter(
                SingleAnalysis.owner == owner,
                SingleAnalysis.repo == repo
            ).first()

            if not existing:                
                missing_tasks.append((owner, repo, user_input, position, framework))

        # 2. 백그라운드 워커 호출 (인자 전달 순서 확인)
        background_tasks.add_task(
            _analysis_pipeline_worker, 
            user_id, report_id, owner_list, repo_list, user_input_list, access_token, missing_tasks, portfolio_path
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
async def _analysis_pipeline_worker(
    user_id, report_id, owner_list, repo_list, user_input_list, 
    access_token, missing_tasks, portfolio_path # 👈 파일 경로 받음
):
    db = SessionLocal()
    repo_paths = [os.path.join(BASE_REPO_DIR, o, r) for o, r in zip(owner_list, repo_list)]
    
    # 포트폴리오 분석 결과 담을 변수 초기화
    portfolio_data_str = "(제공되지 않음)"

    try:
        # ---------------------------------------------------
        # [Step 1] Github 레포지토리 단일 분석 (0~40%)
        # ---------------------------------------------------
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

        # ---------------------------------------------------
        # [Step 2] 포트폴리오 OCR 및 구조화 분석 (40~60%)
        # ---------------------------------------------------
        if portfolio_path and os.path.exists(portfolio_path):
            print(f"📄 [Worker] 포트폴리오 분석 시도: {portfolio_path}")
            await notify_spring(report_id, 45, "PROCESSING")
            
            try:
                # 1. 분석 서비스 호출
                portfolio_json = await process_portfolio_file(portfolio_path)
                
                # 2. 결과 확인
                if "error" in portfolio_json:
                    print(f"⚠️ [Worker] 포트폴리오 분석 내부 에러: {portfolio_json['error']}")
                    # portfolio_data_str은 초기값 그대로 유지됨
                else:
                    # 3. 성공 시 데이터 교체
                    portfolio_data_str = json.dumps(portfolio_json, ensure_ascii=False, indent=2)
                    print("✅ [Worker] 포트폴리오 분석 성공")

            except Exception as e:
                # 4. 치명적 에러(파일 깨짐 등) 발생 시 -> 로그만 찍고 넘어감
                print(f"❌ [Worker] 포트폴리오 처리 중 예외 발생 (무시하고 진행): {e}")
                # portfolio_data_str은 초기값 그대로 유지됨

            finally:
                # 5. 파일 삭제 (성공하든 실패하든 무조건 삭제)
                try:
                    if os.path.exists(portfolio_path):
                        os.remove(portfolio_path)
                        print(f"🗑️ [Worker] 임시 포트폴리오 파일 삭제 완료")
                except Exception:
                    pass
        else:
            print("ℹ️ [Worker] 분석할 포트폴리오 파일 없음 (Skip)")

        await notify_spring(report_id, 60, "PROCESSING")

        # ---------------------------------------------------
        # [Step 3] Github 데이터 DB 로드 (60~70%)
        # ---------------------------------------------------
        analyses = []
        for o, r in zip(owner_list, repo_list):
            ana = db.query(SingleAnalysis).filter(SingleAnalysis.owner == o, SingleAnalysis.repo == r).first()
            if ana: analyses.append(ana)
        
        if not analyses:
            # 레포 분석도 없고 포트폴리오도 없으면 실패 처리
            if portfolio_data_str == "(제공되지 않음)":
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

        # ---------------------------------------------------
        # [Step 4] AI 통합 분석 수행 (70~95%)
        # ---------------------------------------------------
        print(f"📊 [Worker] 다중 레포 + 포트폴리오 통합 분석 시작...")
        
        user_identity_result = await run_multi_repo_identity_analysis(owner_list, repo_list, user_input_list)
        await notify_spring(report_id, 80, "PROCESSING")
        
        # ✅ 포트폴리오 분석이 실패했더라도 초기값 문자열이 넘어가므로 에러 안 남!
        final_result = await multi_analysis(
            user_id=str(user_id), 
            repo_data=repo_data_prepared, 
            portfolio_data=portfolio_data_str 
        )
        
        await notify_spring(report_id, 95, "PROCESSING")

        # ---------------------------------------------------
        # [Step 5] 결과 저장 및 완료 보고 (95~100%)
        # ---------------------------------------------------
        
        # 데이터 형식 변환 (리스트 -> 문자열)
        target_roles_data = final_result.get('target_roles', [])
        target_roles_str = ", ".join(target_roles_data) if isinstance(target_roles_data, list) else str(target_roles_data)

        # Spring 전송용 결과 빌드
        analysis_result_for_spring = {
            "targetRoles": target_roles_str,
            # "coreSkills": json.dumps(final_result.get('core_skills', [])),
            # "projectExperienceSummary": json.dumps(final_result.get('project_experience_summary', [])),
            # "strengthKeywords": json.dumps(final_result.get('strength_keywords', [])),
            # "collaborationSkills": json.dumps(final_result.get('collaboration_skills', [])),
            "userIdentity": user_identity_result,
            "analysisId1": analysis_ids[0] if len(analysis_ids) > 0 else None,
            "analysisId2": analysis_ids[1] if len(analysis_ids) > 1 else None,
            "analysisId3": analysis_ids[2] if len(analysis_ids) > 2 else None
        }

        # DB 업데이트
        report = db.query(CustomUserReport).filter(CustomUserReport.id == report_id).first()

        if report:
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
            print(f"💾 [Worker] 리포트 저장 완료 (ID: {report_id})")
        else:
            # (예외 처리: Insert 로직 생략 가능하면 생략, 필요시 추가)
            pass

# ---------------------------------------------------
        # [Step 6] 모든 채용 공고(JobPosting) 대상 Fit Score 계산 (95~100%)
        # ---------------------------------------------------
        print(f"🎯 [Worker] 모든 공고 대상 적합도 점수 계산 시작 (Report ID: {report_id})")
        
        try:
            # 1. DB에서 모든 공고의 ID만 가져오기 (메모리 효율을 위해)
            # evaluate_fit_score가 내부에서 다시 조회하므로 ID 리스트만 있으면 됩니다.
            posting_ids = db.query(JobPosting.id).all()
            total_postings = len(posting_ids)
            
            if total_postings > 0:
                print(f"🔍 [Scoring] 총 {total_postings}개의 공고 대조 시작")
                
                for idx, (p_id,) in enumerate(posting_ids):
                    try:
                        # 2. 제공해주신 함수 그대로 호출 (절대 수정 금지 원칙 준수)
                        # 입력값 1: 세션(db), 입력값 2: 현재 생성된 리포트ID, 입력값 3: 공고ID
                        evaluate_fit_score(db, report_id, p_id)
                        
                        # 대량 작업 시 진행 상황 로그 (50개 단위)
                        if idx % 50 == 0:
                             print(f"⏳ [Scoring] 진행 중... ({idx}/{total_postings})")
                             
                    except Exception as e:
                        # 개별 공고 계산 에러가 전체 파이프라인을 멈추지 않도록 처리
                        print(f"⚠️ [Scoring Error] 공고 ID {p_id} 건너뜀: {e}")
                        continue
                
                # evaluate_fit_score 내부에서 commit을 한다고 하셨지만, 
                # 안전하게 최종 확인을 위해 출력
                print(f"✅ [Scoring] 모든 공고 적합도 계산 완료")
            else:
                print("ℹ️ [Scoring] 대조할 공고(JobPosting) 데이터가 없습니다.")

        except Exception as e:
            # Step 6 자체에서 발생한 에러 처리
            print(f"❌ [Step 6 Error] 점수 계산 프로세스 중 오류 발생: {e}")

        # ---------------------------------------------------
        # [Step 7] 최종 완료 보고 (100%)
        # ---------------------------------------------------
        await notify_spring(report_id, 100, "COMPLETED", result=analysis_result_for_spring)
        print("✨ [Worker] 모든 프로세스 종료")

    except Exception as e:
        if db: db.rollback()
        await notify_spring(report_id, 0, "FAILED")
        print(f"❌ [Worker Error] 발생: {str(e)}")
        traceback.print_exc()
    finally:
        db.close()
        for path in repo_paths:
            safe_remove_repo(path)