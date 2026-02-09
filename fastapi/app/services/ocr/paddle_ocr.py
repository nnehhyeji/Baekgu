from paddleocr import PaddleOCR
from loguru import logger

# 전역 객체로 한 번만 로드 (메모리 절약)
# 서버 시작 시 로딩됩니다.
try:
    logger.info("🔄 PaddleOCR 모델 로딩 중...")
    ocr_engine = PaddleOCR(
        lang="korean",        
        use_gpu=False,      
        det=True,            
        rec=True,           
        cls=False,          
        enable_mkldnn=False, 
        show_log=False       
    )
    logger.info("✅ PaddleOCR 모델 로딩 완료")
except Exception as e:
    logger.error(f"⚠️ PaddleOCR 로딩 실패 (OCR 기능 불가): {e}")
    ocr_engine = None

def extract_text_from_images(image_paths: list[str]) -> dict:
    """
    이미지 경로 리스트를 받아 OCR 텍스트 결과를 딕셔너리로 반환
    Return: {"page_1.png": ["텍스트1", "텍스트2"], ...}
    """
    if not ocr_engine:
        raise RuntimeError("OCR 엔진이 초기화되지 않았습니다.")

    results = {}
    
    # 페이지 순서 보장을 위해 정렬된 리스트를 순회
    for img_path in image_paths:
        file_name = os.path.basename(img_path)
        logger.info(f"🔍 OCR 분석 중: {file_name}")
        
        try:
            # cls=False가 더 빠름
            out = ocr_engine.ocr(img_path, cls=False)
            
            # 텍스트만 추출 (좌표, 신뢰도 제거)
            # PaddleOCR 결과가 None일 경우 빈 리스트 처리
            if out and out[0]:
                texts = [line[1][0] for line in out[0]]
            else:
                texts = []
                
            results[file_name] = texts
            
        except Exception as e:
            logger.error(f"⚠️ OCR 실패 ({file_name}): {e}")
            results[file_name] = []

    return results