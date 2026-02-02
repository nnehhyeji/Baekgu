
import os
import asyncio
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.services.company_analysis.orchestrator import run_company_analysis
from app.services.jasoseol_crawl.jasosel_crawl import run_recruit_crawl
from app.database import SessionLocal
from app.models import JobPosting
from apscheduler.triggers.cron import CronTrigger
from dotenv import load_dotenv

load_dotenv()

scheduler = AsyncIOScheduler(timezone="Asia/Seoul")

async def scheduled_job():
    print("🕛 [스케줄러] 자정 채용 공고 크롤링 시작")
    
    # 1. 크롤링 실행 (비동기)
    await run_recruit_crawl()
    print("✅ 채용 공고 크롤링 완료")

    # 2. 기업 분석 (비동기)
    db = SessionLocal()
    try:
        unprocessed = db.query(JobPosting).filter(JobPosting.company_analysis == None).all()
        companies = {p.company_name.strip() for p in unprocessed if p.company_name}
        
        print(f"🔎 신규 분석 대상: {len(companies)}개")
        
        for company in companies:
            try:
                print(f"🚀 {company} 분석 중...")
                # await로 비동기 실행 (네트워크 대기 시 다른 작업 처리 가능)
                result = await run_company_analysis(company)
                
                if result and "errorCode" not in result:
                    # DB 업데이트 (DB는 동기)
                    targets = db.query(JobPosting).filter(
                        func.trim(JobPosting.company_name) == company,
                        JobPosting.company_analysis == None
                    ).all()
                    
                    for post in targets:
                        post.company_analysis = result.get("company_summary")
                        post.recent_trend = result.get("recent_trend")
                    db.commit()
            except Exception as e:
                db.rollback()
                print(f"Error {company}: {e}")
                
    finally:
        db.close()
    print("✨ 전체 작업 종료")

async def main():
    # 스케줄러 설정
    scheduler.add_job(scheduled_job, CronTrigger(hour=0, minute=0))    

    scheduler.start()
    print("🚀 비동기 크롤링 워커 시작됨 (Ctrl+C로 종료)")

    # # # 💡 스케줄러에 등록하지 말고 '직접' 호출해서 즉시 실행 확인
    # print("--- [DEBUG] 3. 테스트 작업을 직접 호출합니다 ---", flush=True)
    # try:
    #     await scheduled_job() 
    # except Exception as e:
    #     print(f"--- [DEBUG] ❌ 작업 실행 중 에러 발생: {e} ---", flush=True)
    
    print("🚀 모든 설정 완료. 이제 대기 모드로 들어갑니다.", flush=True)
    
    try:
        # 프로세스 유지
        while True:
            await asyncio.sleep(1000)
    except (KeyboardInterrupt, SystemExit):
        pass

if __name__ == "__main__":
    asyncio.run(main())