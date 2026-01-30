import json
from pathlib import Path

# =========================
# 1. 파일 경로
# =========================
JSON_PATH = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\crawling\job_employee_crawl\recruit_full_data_optimized_20260125.json"
TARGET_COMPANY = "디와이"

# =========================
# 2. job_role 수집
# =========================
job_roles = set()  # 중복 제거용

with open(JSON_PATH, "r", encoding="utf-8") as f:
    data = json.load(f)

for recruit_id, recruit_data in data.items():
    if recruit_data.get("company_name") != TARGET_COMPANY:
        continue

    for q in recruit_data.get("employment_questions", []):
        role = q.get("job_role")
        if role:
            job_roles.add(role.strip())

# =========================
# 3. 최종 리스트
# =========================
job_roles = sorted(job_roles)

print("📌 추출된 job_roles:")
print(job_roles)
