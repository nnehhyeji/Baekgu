from fastapi import FastAPI
from dotenv import load_dotenv
from app.routers.company_analysis import router as analysis_router
from app.routers.github import router as github_router
from app.routers.jasoseol_crawl import router as jasoseol_crawl_router
from app.routers.single_analysis import router as single_analysis_router
from app.routers.recommandation import router as recommandation_analysis_router
from app.routers.coverletter import router as coverletter_router
from app.routers.job_fit import router as job_fit_router
from sqlalchemy import inspect
from .database import engine
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi import Request, status
import json
import sys
from loguru import logger

# --- 로거 설정 ---
# 기본 핸들러 제거 (중복 방지)
logger.remove()

# stdout 기반 로그 설정 (색상 지원 및 포맷 지정)
logger.add(
    sys.stdout,
    colorize=True,
    format="<green>{time:YYYY-MM-DD HH:mm:ss}</green> | <level>{level: <8}</level> | <cyan>{name}</cyan>:<cyan>{function}</cyan>:<cyan>{line}</cyan> - <level>{message}</level>",
    level="INFO"
)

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


def mask_sensitive_info(data: dict) -> dict:
    """
    로그용: 딕셔너리 내 민감한 키의 값을 마스킹 처리합니다.
    (재귀적으로 처리하지 않고 최상위 레벨과 payload 내부를 검사)
    """
    sensitive_keys = {"access_token", "token", "password", "secret", "authorization"}
    masked_data = data.copy()
    
    for key, value in masked_data.items():
        # 1. 키 자체가 민감한 경우
        if key.lower() in sensitive_keys:
            masked_data[key] = "***MASKED***"
        
        # 2. payload가 JSON 문자열인 경우 (현재 사용하시는 구조 대응)
        if key == "payload" and isinstance(value, str):
            try:
                payload_json = json.loads(value)
                # 재귀적으로 내부의 민감 정보 마스킹
                masked_payload = mask_sensitive_info(payload_json)
                masked_data[key] = json.dumps(masked_payload, ensure_ascii=False)
            except json.JSONDecodeError:
                pass  # 파싱 실패 시 원본 유지 (어차피 깨진 데이터)

    return masked_data

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    # 1. 로그용 바디 데이터 정제 (마스킹 적용)
    log_body = exc.body
    try:
        # 바디가 bytes인 경우 디코딩
        if isinstance(log_body, bytes):
            log_body = json.loads(log_body.decode("utf-8"))
        
        # dict 형태라면 마스킹 처리
        if isinstance(log_body, dict):
            log_body = mask_sensitive_info(log_body)
            
    except Exception:
        # 파싱 중 에러 발생 시, 안전을 위해 raw body는 로그에 남기되 
        # 너무 길 수 있으므로 길이 제한을 두거나 문자열로 변환
        log_body = str(exc.body)[:1000] + "..." if str(exc.body) else "Empty"

    # 2. 상세 로그 기록 (서버 관리자만 확인 가능)
    error_details = {
        "method": request.method,
        "url": str(request.url),
        "errors": exc.errors(),
        "unsafe_body": log_body  # 마스킹된 데이터
    }
    # loguru를 사용하여 에러 로그 기록
    logger.error(f"❌ Validation Error: {json.dumps(error_details, indent=2, ensure_ascii=False, default=str)}")
    
    # 3. 클라이언트 응답 (민감 정보 원천 차단)
    # body 필드는 제거하고, 에러 내용만 전달
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "message": "요청 데이터의 형식이 올바르지 않습니다.",
            "detail": exc.errors(),  # 구체적인 틀린 부분(필드명 등)은 알려줌
        },
    )