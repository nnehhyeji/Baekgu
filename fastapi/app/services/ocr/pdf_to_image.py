import uuid
from pdf2image import convert_from_path
from loguru import logger
from tempfile import TemporaryDirectory
import os

# 환경 변수에서 설정 가져오기 (없으면 None)
POPPLER_PATH = os.getenv("POPPLER_PATH")

def convert_pdf_to_images(pdf_path: str, output_dir: str) -> list[str]:
    """
    PDF 파일을 받아 이미지(PNG) 리스트로 변환하고 저장된 경로 리스트를 반환
    """
    try:
        # Poppler 경로 설정 확인
        params = {"dpi": 200, "fmt": "png"}
        
        # POPPLER_PATH가 설정되어 있을 때만(Windows 등) 인자로 전달
        if POPPLER_PATH:
            params["poppler_path"] = POPPLER_PATH
        logger.info(f"📄 PDF 변환 시작 (환경: {'Docker' if not POPPLER_PATH else 'Local'})")
        images = convert_from_path(pdf_path, **params)

        image_paths = []
        for i, img in enumerate(images):
            # 파일명 충돌 방지: uuid 사용
            filename = f"page_{i+1}_{uuid.uuid4().hex[:8]}.png"
            file_path = os.path.join(output_dir, filename)
            
            img.save(file_path, "PNG")
            image_paths.append(file_path)
        logger.info(f"✅ 총 {len(image_paths)} 페이지 변환 완료")
        return image_paths

    except Exception as e:
        logger.error(f"❌ PDF 변환 실패: {e}")
        raise e