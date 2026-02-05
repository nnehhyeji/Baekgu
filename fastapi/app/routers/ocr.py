import os
import uuid
from fastapi import APIRouter, UploadFile, File, HTTPException
from loguru import logger
from app.services.ocr.ocr_service import process_portfolio_file

router = APIRouter(prefix="/fastapi/portfolio", tags=["Portfolio Analysis"])

# 파일을 임시로 저장할 경로 (없으면 생성)
UPLOAD_DIR = "temp_uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/analyze")
async def analyze_portfolio(file: UploadFile = File(...)):
    # 1. 파일 확장자 검사
    if not file.filename.lower().endswith(".pdf"):
        logger.warning(f"PDF 파일만 업로드 가능합니다: {file.filename}")
        raise HTTPException(status_code=400, detail="PDF 파일만 업로드 가능합니다.")

    # 2. 서버에 임시 파일 저장 (이름 충돌 방지를 위해 UUID 사용)
    file_extension = os.path.splitext(file.filename)[1]
    temp_filename = f"{uuid.uuid4()}{file_extension}"
    temp_file_path = os.path.join(UPLOAD_DIR, temp_filename)

    try:
        # 파일 저장
        with open(temp_file_path, "wb") as buffer:
            shutil_contents = await file.read()
            buffer.write(shutil_contents)

        # 3. 우리가 만든 분석 서비스 호출
        logger.info(f"포트폴리오 분석 시작: {file.filename}")
        result = await process_portfolio_file(temp_file_path)

        if "error" in result:
            logger.error(f"OCR 에러 발생 {file.filename}: {result['error']}")
            raise HTTPException(status_code=500, detail="포트폴리오 분석 중 오류가 발생했습니다.")

        return {
            "filename": file.filename,
            "analysis_result": result
        }

    except HTTPException as he:
        raise he
    except Exception:
        logger.exception(f"OCR 분석 중 에러 발생: {file.filename}")
        raise HTTPException(status_code=500, detail="서버 내부 오류가 발생했습니다.")

    finally:
        # 4. 분석이 끝나면 임시 PDF 파일 삭제 (용량 관리)
        if os.path.exists(temp_file_path):
            os.remove(temp_file_path)
            logger.debug(f"임시 파일 삭제 완료: {temp_file_path}")