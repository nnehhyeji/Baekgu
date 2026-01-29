from fastapi import FastAPI
from dotenv import load_dotenv
from contextlib import asynccontextmanager
from app.scheduler import start_scheduler, shutdown_scheduler
from app.routers.company_analysis import router as analysis_router
from app.routers.github import router as github_router
from app.routers.jasoseol_crawl import router as jasoseol_crawl_router
from app.routers.single_analysis import router as single_analysis_router
from app.routers.recommandation import router as recommandation_analysis_router
from app.routers.coverletter import router as coverletter_router
from sqlalchemy import inspect
from .database import engine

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
app.include_router(single_analysis_router)
app.include_router(recommandation_analysis_router)
app.include_router(coverletter_router)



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