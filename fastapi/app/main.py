from fastapi import FastAPI
from dotenv import load_dotenv
from contextlib import asynccontextmanager
from app.routers.company_analysis import router as analysis_router
from app.routers.github import router as github_router
from app.routers.jasoseol_crawl import router as jasoseol_crawl_router
from app.routers.single_analysis import router as single_analysis_router
from app.routers.recommandation import router as recommandation_analysis_router
from app.routers.coverletter import router as coverletter_router
from app.routers.job_fit import router as job_fit_router
from app.routers.ocr import router as ocr_router
from sqlalchemy import inspect
from .database import engine

load_dotenv() 

app = FastAPI()

# 라우터 등록
# 기업 분석 라우터
app.include_router(analysis_router)
app.include_router(github_router)
app.include_router(jasoseol_crawl_router)
app.include_router(single_analysis_router)
app.include_router(recommandation_analysis_router)
app.include_router(coverletter_router)
app.include_router(job_fit_router)
app.include_router(ocr_router)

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