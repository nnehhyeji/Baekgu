import os
import json
import re
import io
import base64
from typing import List, Optional
from PIL import Image
from pydantic import BaseModel
from openai import OpenAI

# 1️⃣ 환경 변수 확인
if not os.getenv("GMS_API_KEY"):
    raise RuntimeError("GMS_API_KEY 환경 변수가 설정되어 있지 않습니다.")

client = OpenAI(
    api_key=os.getenv("GMS_API_KEY"),
    base_url="https://gms.ssafy.io/gmsapi/api.openai.com/v1"
)

# 2️⃣ Pydantic 모델 정의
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

class JobPosting(BaseModel):
    company_name: Optional[str] = None
    job_groups: List[JobGroup] = []

# 3️⃣ 텍스트 정리 및 중복 제거
def clean_text(s: str) -> str:
    return " ".join(s.split())

def dedup_list(items):
    if not items:
        return []
    seen = set()
    result = []
    for item in items:
        if not item:
            continue
        cleaned = clean_text(item)
        key = cleaned.lower()
        if key not in seen:
            seen.add(key)
            result.append(cleaned)
    return result

# 4️⃣ 후처리 함수
def normalize_job_posting(data: dict) -> dict:
    job_groups = data.get("job_groups", [])
    normalized_groups = []
    for group in job_groups:
        group["main_tasks"] = dedup_list(group.get("main_tasks", []))
        group["required_skills"] = dedup_list(group.get("required_skills", []))
        group["qualifications"] = dedup_list(group.get("qualifications", []))
        group["preferred"] = dedup_list(group.get("preferred", []))
        if group.get("job_title"):
            normalized_groups.append(group)
    data["job_groups"] = normalized_groups
    return data

def extract_json(text: str) -> dict:
    text = text.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?", "", text)
        text = re.sub(r"```$", "", text)
        text = text.strip()
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if not match:
        raise ValueError("JSON 객체를 찾을 수 없습니다.")
    return json.loads(match.group())

# 5️⃣ 이미지 변환
def encode_resized_image(path, max_size=1024):
    with Image.open(path) as img:
        width, height = img.size
        if max(width, height) > max_size:
            ratio = max_size / float(max(width, height))
            img = img.resize((int(width*ratio), int(height*ratio)), Image.Resampling.LANCZOS)
        if img.mode in ("RGBA", "P"):
            img = img.convert("RGB")
        buffer = io.BytesIO()
        img.save(buffer, format="JPEG", quality=85)
        return base64.b64encode(buffer.getvalue()).decode()

# 6️⃣ OCR 함수
def extract_job_posting(image_path: str) -> JobPosting:
    image_base64 = encode_resized_image(image_path)

    response = client.chat.completions.create(
        model="gpt-4.1-mini",
        messages=[
            {
                "role": "system",
                "content": (
                    "너는 채용공고 OCR 및 정보 구조화 전문가다. "
                    "이미지에 포함된 텍스트만 사용하며 추측하지 않는다. "
                    "출력은 반드시 JSON 형식만 사용한다."
                )
            },
            {
                "role": "user",
                "content": [
                    {
                        "type": "text",
                        "text": """
JSON 외의 문자가 출력되면 시스템 오류로 간주된다.
이 이미지는 채용공고 이미지다.
이미지 형태는 다음 중 하나일 수 있다.
- 하나의 직무만 있는 단일 채용공고
- 여러 직무가 나열된 표(table) 형태의 채용공고
다음 규칙을 반드시 지켜라.
1. 이미지에 포함된 텍스트만 OCR로 인식하라.
2. 직무 단위로 정보를 분리하라.
   - 단일 직무일 경우 job_groups 배열에 1개만 생성하라.
   - 표 형태일 경우 표의 각 행(row)을 하나의 job_groups 객체로 생성하라.
3. 각 job_groups 객체는 아래 정보를 포함한다.
   - career_level: 신입 / 경력 / 계약직 등
   - employment_type: 정규직 / 계약직 등
   - category: Engineer, IT, R&D, 안전 등 직군
   - job_title: 직무명
   - location: 근무지
4. 동일한 직무(job_title + career_level + location 조합)는 하나의 job_groups 객체로만 생성하라.
5. 채용공고 내용을 아래 항목에 의미적으로 가장 적절하게 분류하라.
6. main_tasks, required_skills, qualifications, preferred 배열 내에서는 의미가 동일한 문장을 하나로 병합하라.
7. 동일한 문장을 두 번 이상 포함하지 마라.
8. string 타입 필드는 값이 없으면 null로 두고 배열 타입 필드는 값이 없으면 빈 배열([])로 둔다.
9. 이미지에 없는 정보는 절대 추측하지 마라. 
10. 회사 소개·홍보·복지 문구는 제외하라.
각 job_groups 객체 내부에 다음 항목을 포함한다.
- 주요업무: 담당업무, 역할, 포지션 설명
- 필요역량: 기술스택, 스킬, 역량
- 자격조건: 필수요건, 지원자격
- 우대사항: 우대조건, 플러스 요건
출력은 반드시 아래 JSON 스키마만 사용하라.
설명, 주석, 마크다운, 코드블록(```)을 절대 포함하지 마라.
출력 JSON 스키마:
{
  "company_name": string | null,
  "job_groups": [
    {
      "career_level": string | null,
      "employment_type": string | null,
      "category": string | null,
      "job_title": string,
      "location": string | null,
      "main_tasks": string[],
      "required_skills": string[],
      "qualifications": string[],
      "preferred": string[]
    }
  ]
}
각 배열 최대 5개.
"""
                    },
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": f"data:image/jpeg;base64,{image_base64}"
                        }
                    }
                ]
            }
        ],
        max_tokens=2000,
        temperature=0.2
    )

    msg = response.choices[0].message.content
    raw = msg[0]["text"] if isinstance(msg, list) else msg

    try:
        data = extract_json(raw)
        data = normalize_job_posting(data)
        return JobPosting(**data)
    except Exception as e:
        raise ValueError(f"OCR JSON 파싱 실패:\n{raw}") from e

# 7️⃣ main()에서 실행 및 JSON 저장
def main():
    # 이미지 이름
    img_name = "101986"
    image_path = f"ocr_images/{img_name}.png"    

    result = extract_job_posting(image_path)
    company_name = result.company_name or img_name
    safe_company_name = re.sub(r'[\\/*?:"<>|]', "_", company_name)
    output_path = f"ocr_results/{safe_company_name}.json"

    # 콘솔 출력
    print("✅ OCR 결과")
    print(json.dumps(result.model_dump(), indent=2, ensure_ascii=False))

    # JSON 저장
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(result.model_dump(), f, indent=2, ensure_ascii=False)

    print(f"✅ OCR 결과가 {output_path}에 저장되었습니다.")

if __name__ == "__main__":
    main()