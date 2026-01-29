import os
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from apscheduler.schedulers.base import STATE_RUNNING
from .services.jasoseol_crawl.jasosel_crawl import run_recruit_crawl
from apscheduler.triggers.date import DateTrigger
from datetime import datetime
from app.database import SessionLocal
from app.models import JobPosting
from app.services.company_analysis.orchestrator import run_company_analysis

scheduler = AsyncIOScheduler(timezone="Asia/Seoul")

# def start_scheduler():
#     if scheduler.state == STATE_RUNNING:
#         print("⏭️ 스케줄러가 이미 실행중입니다.")
#         return
#     scheduler.add_job(
#         run_daily_recruit_crawl,
#         CronTrigger(hour=0, minute=0),
#         id="daily_recruit_crawl",
#         replace_existing=True,
#         max_instances=1,
#         coalesce=True
#     )
#     scheduler.start()

def start_scheduler():
    if scheduler.state != STATE_RUNNING:
        scheduler.start()

    # DateTrigger에 시간을 주지 않으면 '지금 즉시 1회' 실행됩니다.
    scheduler.add_job(
        run_daily_recruit_crawl,
        trigger=DateTrigger(run_date=datetime.now()), 
        id="one_time_crawl"
    )
    print("📢 1회성 크롤링 작업이 예약되었습니다.")


def shutdown_scheduler():
    if scheduler.state == STATE_RUNNING:
        scheduler.shutdown(wait=False)
        print("🛑 스케쥴러를 종료합니다.")
    


def run_daily_recruit_crawl():
    print("🕛 자정 채용 공고 크롤링 시작")

    run_recruit_crawl()

    print("✅ 채용 공고 크롤링 완료")

    db = SessionLocal()
    try:
        # 1. 미분석 기업 명단 추출
        unprocessed_postings = db.query(JobPosting).filter(
            JobPosting.company_analysis == None
        ).all()
        # 이름의 앞뒤 공백을 제거하여 set 생성
        unique_companies = {p.company_name.strip() for p in unprocessed_postings if p.company_name}
        print(f"🔎 신규 분석 대상 기업: {len(unique_companies)}개")

        for company in unique_companies:
            try:
                print(f"🚀 {company} 분석 중...")
                analysis_result = run_company_analysis(company)

                if analysis_result and "errorCode" not in analysis_result:
                    # 2. 리스트 필터링 대신 DB에서 직접 공백 제거 무시 검색                    
                    from sqlalchemy import func
                    postings_to_update = db.query(JobPosting).filter(
                        func.trim(JobPosting.company_name) == company,
                        JobPosting.company_analysis == None
                    ).all()
                    
                    print(f"DEBUG: {company} - 업데이트 대상 DB 조회 결과: {len(postings_to_update)}건")

                    if postings_to_update:
                        for post in postings_to_update:
                            post.company_analysis = analysis_result.get("company_summary", "요약 정보 없음")
                            post.recent_trend = analysis_result.get("recent_trend", "최근 동향 없음")
                        
                        db.commit() # 여기서 실제 DB 반영
                        print(f"✅ {company} 업데이트 성공")
                    else:
                        print(f"⚠️ {company}의 분석 결과는 얻었으나 업데이트할 대상 공고를 찾지 못함 (이름 불일치 의심)")


            except Exception as e:
                db.rollback()
                print(f"❌ {company} 처리 중 오류 발생: {e}")
    finally:
        db.close()    
    print("✨ 모든 기업 분석 및 업데이트 작업 종료")