import os
import re
import json
import asyncio
from typing import List, Optional, Any
from pydantic import BaseModel, field_validator
from openai import AsyncOpenAI
from google.cloud import vision
from dotenv import load_dotenv
from loguru import logger

# 환경변수 로드
load_dotenv()

# ==========================================
# 1. 인증 및 클라이언트 초기화 (전역 설정)
# ==========================================

# OpenAI 클라이언트
client = AsyncOpenAI(
    api_key=os.getenv("GMS_API_KEY"),
    base_url=os.getenv("GMS_GPT_BASE_URL")
)

# GCP Credential 체크
cred_path = os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
if not cred_path or not os.path.exists(cred_path):
    # 에러를 내지 않고 경고만 출력 (서버 실행 자체를 막지 않기 위해)
    logger.warning(f"⚠️ [경고] GOOGLE_APPLICATION_CREDENTIALS 경로가 없거나 잘못됨: {cred_path}")
    vision_client = None
else:
    try:
        # 🔥 [핵심 수정] 클라이언트를 여기서 한 번만 생성합니다!
        logger.info("✅ Google Vision API 클라이언트 초기화 중...")
        vision_client = vision.ImageAnnotatorClient()
        logger.info("✅ Google Vision API 클라이언트 준비 완료")
    except Exception as e:
        logger.error(f"❌ Google Vision Client 생성 실패: {e}")
        vision_client = None


# ==========================================
# 2. 데이터 모델
# ==========================================
class StructuredJobInfo(BaseModel):
    job_role: str
    job_info: List[str] = []

    @field_validator('job_info', mode='before')
    @classmethod
    def validate_job_info(cls, v: Any) -> List[str]:
        if not isinstance(v, list):
            return []
        
        # 1. 요소가 리스트인 것(중첩 배열)은 제외
        # 2. 빈 값이나 None 제외
        # 3. 모든 요소를 문자열(str)로 강제 변환
        cleaned = [
            str(item).strip() 
            for item in v 
            if not isinstance(item, list) and item is not None and str(item).strip() != ""
        ]
        return cleaned

class JobPostingResult(BaseModel):
    company: Optional[str] = None
    jobs: List[StructuredJobInfo] = []


# ==========================================
# 3. 유틸리티 함수
# ==========================================
def extract_json(text: str) -> dict:
    text = re.sub(r"```json|```", "", text).strip()
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if not match:
        raise ValueError("JSON 객체를 찾을 수 없습니다.")
    return json.loads(match.group())

def _run_google_vision_ocr_sync(image_path: str) -> str:
    """
    [Sync] 이미 생성된 vision_client를 재사용하여 OCR 수행
    """
    # 클라이언트가 정상적으로 생성되지 않았으면 중단
    if vision_client is None:
        raise RuntimeError("Google Vision Client가 초기화되지 않았습니다.")

    try:
        with open(image_path, "rb") as f:
            content = f.read()
        
        image = vision.Image(content=content)
        
        # 🔥 전역 변수 vision_client 재사용
        response = vision_client.text_detection(image=image)
        
        if response.error.message:
            raise RuntimeError(f"Google Vision API Error: {response.error.message}")
            
        return response.text_annotations[0].description if response.text_annotations else ""
        
    except Exception as e:
        logger.error(f"❌ Google Vision OCR 실패: {e}")
        raise e


# ==========================================
# 4. 메인 비동기 함수
# ==========================================
async def process_ocr_analysis(image_path: str, company_name: str, job_roles: List[str]) -> Optional[dict]:
    # 1. 파일 경로 체크
    if not os.path.exists(image_path):
        logger.warning(f"⚠️ 이미지가 존재하지 않습니다: {image_path}")
        return None
    
    # 2. 폴더인지 체크 (안전장치)
    if os.path.isdir(image_path):
        logger.error(f"❌ [Error] 입력된 경로는 파일이 아니라 폴더입니다: {image_path}")
        return None

    try:
        loop = asyncio.get_running_loop()
        # 동기 함수를 스레드풀에서 실행
        ocr_text = await loop.run_in_executor(None, _run_google_vision_ocr_sync, image_path)

        if not ocr_text or not ocr_text.strip():
            return None

        prompt = f"""
        너는 채용공고 구조화 AI다.
        아래 텍스트는 하나의 채용공고 이미지에서 OCR로 추출된 원문이다
        이 공고에는 여러 개의 직무가 포함되어 있다.
        
        ❗이 공고에 포함된 job_role 목록 : {job_roles}

        ❗규칙:
        - 회사는 반드시 1개
        - 각 job_role마다 job_info 배열 생성
        - 아래 항목들과 관련된 내용은 모두 job_info에 포함:
        - 담당업무, 주요업무, 업무내용, ...
        - 자격요건, 지원자격, 기본사항, 필요역량, 필수사항, ...
        - 우대사항, 우대역량, ...
        - OCR 텍스트에 명시된 정보만 사용 (추측 금지)
        - 정보가 없으면 빈 배열 []
        - 반드시 JSON만 출력
        - JSON 외 텍스트 출력 금지

        출력 형식:
        {{
          "company": string | null,
            "jobs": [
                {{
                    "job_role": string,
                    "job_info": string[]
                }}
            ]
        }}

        OCR 원문:
        \"\"\"{ocr_text}\"\"\"
        """

        response = await client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "You are a strict JSON-only extractor."},
                {"role": "user", "content": prompt}
            ],
            temperature=0,
            max_tokens=2000,
            response_format={"type": "json_object"}
        )

        raw_content = response.choices[0].message.content
        data_dict = extract_json(raw_content)
        
        validated_data = JobPostingResult(**data_dict)
        return validated_data.model_dump()

    except Exception as e:
        logger.error(f"❌ OCR 분석 프로세스 중 오류 발생: {e}")
        return None
```