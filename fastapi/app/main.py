from fastapi import FastAPI
from dotenv import load_dotenv
from contextlib import asynccontextmanager
from app.scheduler import start_scheduler, shutdown_scheduler
from app.routers.company_analysis import router as analysis_router
from app.routers.github import router as github_router
from app.routers.jasoseol_crawl import router as jasoseol_crawl_router

from sqlalchemy import inspect
from .database import engine

# from sqlalchemy.orm import Session
# from .database import SessionLocal, engine
# from . import models

load_dotenv() 

# 스케쥴러
@asynccontextmanager
async def lifespan(app: FastAPI):
    # 시작
    
    start_scheduler()
    yield
    # 종료
    shutdown_scheduler()


app = FastAPI(lifespan=lifespan)

# 라우터 등록
# 기업 분석 라우터
app.include_router(analysis_router)
app.include_router(github_router)
app.include_router(jasoseol_crawl_router)



@app.get("/")
def root():
    return {"message": "Hello World"}

@app.get("/show-tables")
def get_db_tables():
    inspector = inspect(engine)
    tables = inspector.get_table_names()
    return {
        "database": engine.url.database,
        "tables": tables,
        "status": "connected"
    }


# # DB 저장 로직
# # 테이블 생성 (이미 Spring에서 만들었다면 생략 가능)
# models.Base.metadata.create_all(bind=engine)

# def save_recruit_data(data_list):
#     db = SessionLocal()
#     try:
#         for item in data_list:
#             # 중복 체크 로직 (예: rid와 job_role이 같은게 있는지 확인)
#             db_item = models.Recruit(
#                 rid=item['rid'],
#                 company_name=item['company_name'],
#                 recruit_title=item['recruit_title'],
#                 job_role=item['job_role'],             
#                 employment_start_date=item['employment_start_date'],
#                 employment_end_date=item['employment_end_date'],
#                 question_text=item['question_text'],
#                 detail_url=item['detail_url']
#             )
#             db.add(db_item)

#         db.commit() # 한꺼번에 커밋 (성능 이점)
#     except Exception as e:
#         print(f"DB 저장 중 오류 발생: {e}")
#         db.rollback()
#     finally:
#         db.close()