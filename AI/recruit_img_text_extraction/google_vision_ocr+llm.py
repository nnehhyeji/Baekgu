import os
import json
from datetime import datetime
from dotenv import load_dotenv
from google.cloud import vision
from openai import OpenAI

# =========================
# 0. 환경 변수
# =========================
load_dotenv()

# OpenAI (GMS)
openai_client = OpenAI(
    api_key=os.getenv("GMS_API_KEY"),
    base_url=os.getenv("GMS_GPT_BASE_URL")
)

# GCP Credential
cred_path = os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
if not cred_path or not os.path.exists(cred_path):
    raise RuntimeError("GOOGLE_APPLICATION_CREDENTIALS 경로가 올바르지 않습니다.")

# =========================
# 1. 경로 설정
# =========================
company = "디와이"

################# 자소설닷컴 크롤링에서, 해당 회사의 job_role들 get해와서 리스트로 프롬프트에 추가해주기 ######################
# job_roles_from_crawling.py 참고
job_roles = ['[DY]공시', '[DY]IR 및 지배구조', '[DY INNOVATE]특장 해외 CS', '[DY INNOVATE]EV 해외 (일본) CS', '[DY INNOVATE]EV 자율주행 설계', '[DY INNOVATE]세차기 제어 설계']

IMAGE_PATH = rf"C:\Users\SSAFY\Desktop\S14P11B111\AI\recruit_img_text_extraction\recruit_img\{company}.png"

OUTPUT_DIR = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\recruit_img_text_extraction\output"
os.makedirs(OUTPUT_DIR, exist_ok=True)

OCR_JSON_PATH = os.path.join(
    OUTPUT_DIR,
    f"{company}_ocr.json"
)

# =========================
# 2. Google Vision OCR
# =========================
def run_google_vision_ocr(image_path: str) -> dict:
    client = vision.ImageAnnotatorClient()

    with open(image_path, "rb") as f:
        content = f.read()

    image = vision.Image(content=content)
    response = client.text_detection(image=image)

    if response.error.message:
        raise RuntimeError(response.error.message)

    full_text = response.text_annotations[0].description if response.text_annotations else ""

    return {
        "company": company,
        "image_path": image_path,
        "ocr_engine": "google_vision",
        "created_at": datetime.now().isoformat(),
        "text": full_text
    }

# =========================
# 3. OCR 실행 (항상 1회)
# =========================
print("🔍 Google Vision OCR 실행")

ocr_data = run_google_vision_ocr(IMAGE_PATH)

with open(OCR_JSON_PATH, "w", encoding="utf-8") as f:
    json.dump(ocr_data, f, ensure_ascii=False, indent=2)

ocr_text = ocr_data.get("text", "").strip()
if not ocr_text:
    raise RuntimeError("OCR 결과가 비어 있습니다.")

# =========================
# 4. LLM 프롬프트
# =========================
def build_prompt(ocr_text: str) -> str:
    return f"""
너는 채용공고 구조화 AI다.

아래 텍스트는 하나의 채용공고 이미지에서 OCR로 추출된 원문이다.
이 공고에는 여러 개의 직무가 포함되어 있다.

❗해당 공고에 포함된 job_role 목록 : {job_roles}


❗규칙:
- 회사는 반드시 1개
- 각 job_role마다 job_info 배열 생성
- 다음 내용은 모두 job_info에 포함:
  - 담당업무, 주요업무
  - 자격요건, 지원자격, 기본사항, 필요역량
  - 우대사항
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

# =========================
# 5. LLM 호출
# =========================
response = openai_client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[
        {"role": "system", "content": "You are a strict JSON-only extractor."},
        {"role": "user", "content": build_prompt(ocr_text)}
    ],
    temperature=0
)

structured_text = response.choices[0].message.content
structured_data = json.loads(structured_text)

# =========================
# 6. 안전 필터
# =========================
INVALID_ROLE_KEYWORDS = ["신입", "경력", "계약직", "인턴"]

structured_data["jobs"] = [
    job for job in structured_data.get("jobs", [])
    if not any(x in job.get("job_role", "") for x in INVALID_ROLE_KEYWORDS)
]

# =========================
# 7. 저장
# =========================
OUTPUT_PATH = os.path.join(
    OUTPUT_DIR,
    f"{company}_jobs_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
)

with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
    json.dump(structured_data, f, ensure_ascii=False, indent=2)

print("✅ 채용공고 구조화 완료")
print(f"📄 OCR 저장 경로: {OCR_JSON_PATH}")
print(f"📄 구조화 결과 경로: {OUTPUT_PATH}")
print("\n===== 미리보기 =====")
print(json.dumps(structured_data, ensure_ascii=False, indent=2)[:600])
