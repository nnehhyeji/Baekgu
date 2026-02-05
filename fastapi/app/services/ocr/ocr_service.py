import os
import shutil
import asyncio
from tempfile import TemporaryDirectory
from loguru import logger
from fastapi import UploadFile

from app.services.ocr.pdf_to_image import convert_pdf_to_images
from app.services.ocr.paddle_ocr import extract_text_from_images
from app.services.ocr.ocr_structure import structure_portfolio_data

async def process_portfolio_file(file_path: str):
    """
    로컬에 저장된 PDF 파일 경로를 받아 -> OCR -> JSON 구조화 결과 반환
    """
    # 임시 디렉토리 생성 (함수 끝나면 자동 삭제됨)
    with TemporaryDirectory() as temp_dir:
        logger.info(f"📂 임시 작업 공간 생성: {temp_dir}")
        
        # 1. PDF -> 이미지 변환 (Blocking IO이므로 비동기 래핑 추천)
        # pdf2image는 CPU를 많이 쓰므로 loop.run_in_executor 사용이 좋음
        loop = asyncio.get_running_loop()
        image_paths = await loop.run_in_executor(
            None, convert_pdf_to_images, file_path, temp_dir
        )
        
        if not image_paths:
            return {"error": "이미지 변환 실패"}

        # 2. OCR 수행 (Blocking IO)
        ocr_result_dict = await loop.run_in_executor(
            None, extract_text_from_images, image_paths
        )

        # 3. LLM 구조화 (Async IO)
        final_json = await structure_portfolio_data(ocr_result_dict)
        logger.info("✨ 포트폴리오 분석 완료")
        logger.debug(f'{final_json}')
        return final_json