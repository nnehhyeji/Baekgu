import os
import json
import traceback
from fastapi import BackgroundTasks
from app.database import SessionLocal 
from app.models import SingleAnalysis, CoreFeature, CustomUserReport 
from app.services.single_analysis.single_analysis import run_github_single_analysis
from app.services.recommandation.user_identity import run_multi_repo_identity_analysis
from app.services.recommandation.multi_analysis import multi_analysis
from app.services.github.github_clone import run_github_analysis

async def handle_analysis_orchestration(
    user_id: int,
    owner_list: list, 
    repo_list: list, 
    user_input_list: list, 
    background_tasks: BackgroundTasks
):
    db = SessionLocal()
    try:
        missing_tasks = []
        # 1. 상태 확인 (DB 조회)
        for owner, repo, user_input in zip(owner_list, repo_list, user_input_list):
            existing = db.query(SingleAnalysis).filter(
                SingleAnalysis.owner == owner,
                SingleAnalysis.repo == repo
            ).first()

            if not existing:
                missing_tasks.append((owner, repo, user_input))

        # 2. 모든 분석이 이미 완료되었더라도 파이프라인 워커를 호출하여 
        #    다중 분석(MultiAnalysis) 리포트를 생성하도록 유도합니다.
        background_tasks.add_task(
            _analysis_pipeline_worker, 
            user_id, owner_list, repo_list, user_input_list, missing_tasks
        )

        status_msg = f"{len(missing_tasks)}개의 신규 레포 분석 및 리포트 생성을 시작합니다." if missing_tasks else "기존 분석 데이터를 기반으로 리포트 생성을 시작합니다."
        
        return {
            "status": "processing",
            "message": status_msg
        }
    finally:
        db.close()

async def _analysis_pipeline_worker(user_id, owner_list, repo_list, user_input_list, missing_tasks):
    db = SessionLocal()
    try:
        # 1. 누락된 단일 분석 수행 (run_github_single_analysis 내부에서 DB 저장까지 완료됨)
        for owner, repo_name, user_input in missing_tasks:
            print(f"📡 [Worker] 분석 시작: {owner}/{repo_name}")
            run_github_analysis(owner, repo_name)
            # 함수 내부에서 SingleAnalysis 및 CoreFeature 저장 후 ID 반환
            run_github_single_analysis(owner, repo_name, user_input, user_id)
            print(f"✅ [Worker] 분석 및 DB 저장 완료: {owner}/{repo_name}")

        # 2. 최종 분석 대상 3개 프로젝트 데이터 준비 (DB에서 다시 읽기)
        analyses = []
        for o, r in zip(owner_list[:3], repo_list[:3]):
            ana = db.query(SingleAnalysis).filter(
                SingleAnalysis.owner == o,
                SingleAnalysis.repo == r
            ).first()
            if ana:
                analyses.append(ana)
        
        if not analyses:
            print("❌ 분석할 수 있는 데이터가 DB에 없습니다.")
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

        # 3. AI 분석 수행 (Identity 및 Multi 리포트)
        print(f"📊 [Worker] 다중 레포 통합 분석 시작...")
        user_identity_result = await run_multi_repo_identity_analysis(owner_list, repo_list, user_input_list)
        final_result = await multi_analysis(str(user_id), repo_data_prepared)

        # 4. MultiAnalysis 테이블 저장
        # 만약 DB 모델의 컬럼이 JSON 타입이 아니라 String/Text 타입이라면 json.dumps가 필요합니다.
        # 여기서는 일반적인 리스트 데이터를 안전하게 처리하는 방식으로 작성했습니다.

        new_multi = CustomUserReport(
            user_id=user_id,  # user_id 저장 누락 주의!
            target_roles=final_result.get('target_roles'),
            
            # ⚠️ 리스트 데이터 처리: 모델이 JSON 타입이면 그대로, 
            # 만약 String 타입이면 json.dumps(final_result.get('core_skills', [])) 사용
            core_skills=final_result.get('core_skills', []),
            project_experience_summary=final_result.get('project_experience_summary', []),
            strength_keywords=final_result.get('strength_keywords', []),
            collaboration_skills=final_result.get('collaboration_skills', []),
            
            # run_multi_repo_identity_analysis가 이제 문자열을 리턴하므로 str() 없이 바로 대입
            user_identity=user_identity_result, 
            
            # 가변 레포 대응 (이미 잘 짜여진 코드입니다)
            analysis_id_1=analysis_ids[0] if len(analysis_ids) > 0 else None,
            analysis_id_2=analysis_ids[1] if len(analysis_ids) > 1 else None,
            analysis_id_3=analysis_ids[2] if len(analysis_ids) > 2 else None
        )

        db.add(new_multi)
        db.commit()
 
        print("✨ [Worker] 모든 프로세스 종료 및 MultiAnalysis 저장 완료")

    except Exception as e:
        db.rollback()
        print(f"❌ [Worker Error] 발생: {str(e)}")
        traceback.print_exc()
    finally:
        db.close()