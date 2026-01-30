import os
import re
import json
import asyncio
from typing import List, Optional
from pydantic import BaseModel
from openai import AsyncOpenAI
from google.cloud import vision



client = AsyncOpenAI(
    api_key=os.getenv("GMS_API_KEY"),
    base_url=os.getenv("GMS_GPT_BASE_URL")
)

# GCP Credential
cred_path = os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
if not cred_path or not os.path.exists(cred_path):
    raise RuntimeError("GOOGLE_APPLICATION_CREDENTIALS 경로가 올바르지 않습니다.")

# Pydantic 모델
class StructuredJobInfo(BaseModel):
    job_role: str
    job_info: List[str] = []

class JobPostingResult(BaseModel):
    company: Optional[str] = None
    jobs: List[StructuredJobInfo] = []

def extract_json(text: str) -> dict:
    text = re.sub(r"```json|```", "", text).strip()
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if not match:
        raise ValueError("JSON 객체를 찾을 수 없습니다.")
    return json.loads(match.group())

def _run_google_vision_ocr_sync(image_path: str) -> str:
    try:
        vision_client = vision.ImageAnnotatorClient()
        with open(image_path, "rb") as f:
            content = f.read()
        image = vision.Image(content=content)
        response = vision_client.text_detection(image=image)
        if response.error.message:
            raise RuntimeError(f"Google Vision API Error: {response.error.message}")
        return response.text_annotations[0].description if response.text_annotations else ""
    except Exception as e:
        print(f"❌ Google Vision OCR 실패: {e}")
        raise e


async def process_ocr_analysis(image_path: str, company_name: str, job_roles: List[str]) -> Optional[dict]:
    if not os.path.exists(image_path):
        print(f"⚠️ 이미지가 존재하지 않습니다: {image_path}")
        return None

    try:
        loop = asyncio.get_running_loop()
        ocr_text = await loop.run_in_executor(None, _run_google_vision_ocr_sync, image_path)

        if not ocr_text.strip():
            return None

        prompt = f"""
        너는 채용공고 구조화 AI다.
        아래 텍스트는 '{company_name}'의 채용공고 이미지에서 OCR로 추출된 원문이다.
        
        ❗이 공고에 포함된 job_role 목록 : {job_roles}

        ❗규칙:
        - 회사는 '{company_name}'으로 고정
        - 위 'job_role 목록'에 있는 직무를 기준으로 내용을 분류해라.
        - 각 job_role마다 'job_info' 배열을 생성해라.
        - 'job_info'에는 다음 내용을 모두 포함해서 문자열 리스트로 정리해라:
          - 담당업무, 주요업무
          - 자격요건, 지원자격, 기본사항, 필요역량
          - 우대사항
        - OCR 텍스트에 명시된 정보만 사용 (추측 금지)
        - 정보가 없으면 빈 배열 []
        - 반드시 JSON 형식으로만 출력해라.

        출력 형식:
        {{
          "company": "{company_name}",
          "jobs": [
            {{
              "job_role": "직무명",
              "job_info": ["업무 내용1", "자격 요건1", "우대 사항1"]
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
            max_tokens=2000
        )

        raw_content = response.choices[0].message.content
        data_dict = extract_json(raw_content)
        
        validated_data = JobPostingResult(**data_dict)
        return validated_data.model_dump()

    except Exception as e:
        print(f"❌ OCR 분석 프로세스 중 오류 발생: {e}")
        return None

# import os
# import io
# import re
# import json
# import base64
# from typing import List, Optional
# from PIL import Image
# from pydantic import BaseModel
# from openai import AsyncOpenAI 


# # 비동기 클라이언트 설정
# client = AsyncOpenAI(
#     api_key=os.getenv("GMS_API_KEY"),
#     base_url=os.getenv("GMS_GPT_BASE_URL")
# )

# # --- Pydantic 모델 ---
# class JobGroup(BaseModel):
#     career_level: Optional[str] = None
#     employment_type: Optional[str] = None
#     category: Optional[str] = None
#     job_title: str
#     location: Optional[str] = None
#     main_tasks: List[str] = []
#     required_skills: List[str] = []
#     qualifications: List[str] = []
#     preferred: List[str] = []

# class JobPostingOCR(BaseModel):
#     company_name: Optional[str] = None
#     job_groups: List[JobGroup] = []

# # --- 유틸리티 함수 (CPU 작업이므로 동기 유지) ---
# def encode_resized_image(path, max_size=1024, max_mb=2):
#     with Image.open(path) as img:
#         width, height = img.size
#         if max(width, height) > max_size:
#             ratio = max_size / float(max(width, height))
#             img = img.resize((int(width*ratio), int(height*ratio)), Image.Resampling.LANCZOS)
#         if img.mode in ("RGBA", "P"):
#             img = img.convert("RGB")
#         quality = 85
#         while True:
#             buffer = io.BytesIO()
#             img.save(buffer, format="JPEG", quality=quality)
#             size_kb = len(buffer.getvalue()) / 1024
#             if size_kb <= max_mb * 1024 or quality <= 30:
#                 break
#             quality -= 10
#         buffer = io.BytesIO()
#         img.save(buffer, format="JPEG", quality=85)
#         return base64.b64encode(buffer.getvalue()).decode()

# def extract_json(text: str) -> dict:
#     text = re.sub(r"```json|```", "", text).strip()
#     match = re.search(r"\{.*\}", text, re.DOTALL)
#     if not match:
#         raise ValueError(f"JSON 객체를 찾을 수 없습니다.")
#     return json.loads(match.group())

# # --- 핵심 분석 함수 (Async 변경) ---
# async def process_ocr_analysis(image_path: str) -> Optional[dict]:
#     """
#     [Async] 이미지 경로를 받아 OCR 분석 후 dict 형태로 반환
#     """
#     if not os.path.exists(image_path):
#         print(f"⚠️ 이미지가 존재하지 않습니다: {image_path}")
#         return None

#     try:
#         # 이미지 인코딩은 CPU 작업이므로 여기서 바로 수행 (오래 걸리면 run_in_executor 고려)
#         image_base64 = encode_resized_image(image_path)
        
#         # await로 변경
#         response = await client.chat.completions.create(
#             model="gpt-4o-mini", 
#             messages=[
#                 {"role": "system", "content": "너는 채용공고 OCR 및 정보 구조화 전문가다. 출력은 반드시 JSON 형식만 사용한다."},
#                 {"role": "user", "content": [
#                     {"type": "text", "text": """이미지에서 직무별 주요업무, 필요역량, 자격조건, 우대사항을 JSON으로 추출해라... (생략) ..."""},
#                     {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{image_base64}"}}
#                 ]}
#             ],
#             max_tokens=2000,
#             temperature=0.2
#         )

#         raw_content = response.choices[0].message.content
#         data = extract_json(raw_content)
#         validated_data = JobPostingOCR(**data)
#         return validated_data.model_dump()

#     except Exception as e:
#         print(f"❌ OCR 처리 중 오류 발생: {e}")
#         return None