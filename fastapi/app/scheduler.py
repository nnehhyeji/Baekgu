import os
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from apscheduler.schedulers.base import STATE_RUNNING
from .services.jasoseol_crawl.jasosel_crawl import run_recruit_crawl
from apscheduler.triggers.date import DateTrigger
from datetime import datetime

scheduler = AsyncIOScheduler(timezone="Asia/Seoul")

def start_scheduler():
    if scheduler.state == STATE_RUNNING:
        print("⏭️ 스케줄러가 이미 실행중입니다.")
        return
    scheduler.add_job(
        run_daily_recruit_crawl,
        CronTrigger(hour=0, minute=0),
        id="daily_recruit_crawl",
        replace_existing=True,
        max_instances=1,
        coalesce=True
    )
    scheduler.start()

# def start_scheduler():
#     if scheduler.state != STATE_RUNNING:
#         scheduler.start()

#     # DateTrigger에 시간을 주지 않으면 '지금 즉시 1회' 실행됩니다.
#     scheduler.add_job(
#         run_daily_recruit_crawl,
#         trigger=DateTrigger(run_date=datetime.now()), 
#         id="one_time_crawl"
#     )
#     print("📢 1회성 크롤링 작업이 예약되었습니다.")


def shutdown_scheduler():
    if scheduler.state == STATE_RUNNING:
        scheduler.shutdown(wait=False)
        print("🛑 스케쥴러를 종료합니다.")
    


def run_daily_recruit_crawl():
    print("🕛 자정 채용 공고 크롤링 시작")

    run_recruit_crawl()

    print("✅ 채용 공고 크롤링 완료")