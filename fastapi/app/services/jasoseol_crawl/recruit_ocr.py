import os
import io
import re
import json
import base64
from typing import List, Optional
from PIL import Image
from pydantic import BaseModel
from openai import AsyncOpenAI 


# 비동기 클라이언트 설정
client = AsyncOpenAI(
    api_key=os.getenv("GMS_API_KEY"),
    base_url=os.getenv("GMS_GPT_BASE_URL")
)

# --- Pydantic 모델 ---
class JobGroup(BaseModel):
    career_level: Optional[str] = None
    employment_type: Optional[str] = None
    category: Optional[str] = None
    job_title: str
    location: Optional[str] = None
    main_tasks: List[str] = []
    required_skills: List[str] = []
    qualifications: List[str] = []
    preferred: List[str] = []

class JobPostingOCR(BaseModel):
    company_name: Optional[str] = None
    job_groups: List[JobGroup] = []

# --- 유틸리티 함수 (CPU 작업이므로 동기 유지) ---
def encode_resized_image(path, max_size=1024, max_mb=2):
    with Image.open(path) as img:
        width, height = img.size
        if max(width, height) > max_size:
            ratio = max_size / float(max(width, height))
            img = img.resize((int(width*ratio), int(height*ratio)), Image.Resampling.LANCZOS)
        if img.mode in ("RGBA", "P"):
            img = img.convert("RGB")
        quality = 85
        while True:
            buffer = io.BytesIO()
            img.save(buffer, format="JPEG", quality=quality)
            size_kb = len(buffer.getvalue()) / 1024
            if size_kb <= max_mb * 1024 or quality <= 30:
                break
            quality -= 10
        buffer = io.BytesIO()
        img.save(buffer, format="JPEG", quality=85)
        return base64.b64encode(buffer.getvalue()).decode()

def extract_json(text: str) -> dict:
    text = re.sub(r"```json|```", "", text).strip()
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if not match:
        raise ValueError(f"JSON 객체를 찾을 수 없습니다.")
    return json.loads(match.group())

# --- 핵심 분석 함수 (Async 변경) ---
async def process_ocr_analysis(image_path: str) -> Optional[dict]:
    """
    [Async] 이미지 경로를 받아 OCR 분석 후 dict 형태로 반환
    """
    if not os.path.exists(image_path):
        print(f"⚠️ 이미지가 존재하지 않습니다: {image_path}")
        return None

    try:
        # 이미지 인코딩은 CPU 작업이므로 여기서 바로 수행 (오래 걸리면 run_in_executor 고려)
        image_base64 = encode_resized_image(image_path)
        
        # await로 변경
        response = await client.chat.completions.create(
            model="gpt-4o-mini", 
            messages=[
                {"role": "system", "content": "너는 채용공고 OCR 및 정보 구조화 전문가다. 출력은 반드시 JSON 형식만 사용한다."},
                {"role": "user", "content": [
                    {"type": "text", "text": """이미지에서 직무별 주요업무, 필요역량, 자격조건, 우대사항을 JSON으로 추출해라... (생략) ..."""},
                    {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{image_base64}"}}
                ]}
            ],
            max_tokens=2000,
            temperature=0.2
        )

        raw_content = response.choices[0].message.content
        data = extract_json(raw_content)
        validated_data = JobPostingOCR(**data)
        return validated_data.model_dump()

    except Exception as e:
        print(f"❌ OCR 처리 중 오류 발생: {e}")
        return None

# import os
# import io
# import re
# import json
# import base64
# from typing import List, Optional
# from PIL import Image
# from pydantic import BaseModel
# from openai import OpenAI
# from dotenv import load_dotenv

# load_dotenv()

# # OpenAI 클라이언트 설정
# client = OpenAI(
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

# # --- 유틸리티 함수 ---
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
            
#             # 설정한 MB보다 작아지거나 퀄리티가 너무 낮아지면 중단
#             if size_kb <= max_mb * 1024 or quality <= 30:
#                 break
#             quality -= 10  # 용량이 크면 퀄리티를 10씩 낮춤
#         buffer = io.BytesIO()
#         img.save(buffer, format="JPEG", quality=85)
#         return base64.b64encode(buffer.getvalue()).decode()

# def extract_json(text: str) -> dict:
#     # 1. 마크다운 코드 블록 표시 제거
#     text = re.sub(r"```json|```", "", text).strip()
    
#     # 2. JSON 객체 추출
#     match = re.search(r"\{.*\}", text, re.DOTALL)
#     if not match:
#         raise ValueError(f"JSON 객체를 찾을 수 없습니다. 응답 내용: {text[:100]}...")
    
#     return json.loads(match.group())

# # --- 핵심 분석 함수 ---
# def process_ocr_analysis(image_path: str) -> Optional[dict]:
#     """
#     이미지 경로를 받아 OCR 분석 후 dict 형태로 반환합니다.
#     """
#     if not os.path.exists(image_path):
#         print(f"⚠️ 이미지가 존재하지 않습니다: {image_path}")
#         return None

#     try:
#         image_base64 = encode_resized_image(image_path)
        
#         response = client.chat.completions.create(
#             model="gpt-4.1-mini",
#             messages=[
#                 {"role": "system", "content": "너는 채용공고 OCR 및 정보 구조화 전문가다. 출력은 반드시 JSON 형식만 사용한다."},
#                 {"role": "user", "content": [
#                     {"type": "text", "text": """이미지에서 직무별 주요업무, 필요역량, 자격조건, 우대사항을 JSON으로 추출해라. JSON 외에 아무것도 말하지 마라. 반드시 아래 JSON 구조를 지켜서 응답해줘. 한글 키를 사용하지 말고 아래 영어 키를 사용해: { "company_name": "...", "job_groups": [ { "job_title": "...", "main_tasks": ["리스트"], "required_skills": ["리스트"], "qualifications": ["리스트"], "preferred": ["리스트"] } ] }"""},
#                     {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{image_base64}"}}
#                 ]}
#             ],
#             max_tokens=2000,
#             temperature=0.2
#         )

#         raw_content = response.choices[0].message.content
#         data = extract_json(raw_content)
        
#         # Pydantic을 이용한 데이터 검증 및 정규화
#         validated_data = JobPostingOCR(**data)
#         return validated_data.model_dump()

#     except Exception as e:
#         print(f"❌ OCR 처리 중 오류 발생: {e}")
#         return None