import os
import json
import re
import requests
from urllib.parse import urlparse

# ==============================
# 설정
# ==============================
INPUT_JSON = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\job_employee_crawl\recruit_full_data_optimized_20260125.json"
OUTPUT_DIR = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\job_employee_crawl\recruit_img"

os.makedirs(OUTPUT_DIR, exist_ok=True)

HEADERS = {
    "User-Agent": "Mozilla/5.0"
}

# ==============================
# 파일명 정제
# ==============================
def sanitize_filename(name: str) -> str:
    """
    파일명에 사용할 수 없는 문자 제거
    """
    name = name.strip()
    name = re.sub(r"[\\/:*?\"<>|]", "", name)
    name = re.sub(r"\s+", "_", name)
    return name


# ==============================
# 이미지 다운로드
# ==============================
def download_image(url: str, save_path: str):
    res = requests.get(url, headers=HEADERS, timeout=15)
    res.raise_for_status()

    with open(save_path, "wb") as f:
        f.write(res.content)


# ==============================
# 메인 로직
# ==============================
def main():
    with open(INPUT_JSON, "r", encoding="utf-8") as f:
        data = json.load(f)

    success = 0
    skipped = 0

    for rid, item in data.items():
        company_name = item.get("company_name")
        image_url = item.get("recruit_image")

        if not company_name or not image_url:
            skipped += 1
            continue

        safe_name = sanitize_filename(company_name)
        file_path = os.path.join(OUTPUT_DIR, f"{safe_name}.png")

        # 이미 다운로드된 경우 스킵
        if os.path.exists(file_path):
            skipped += 1
            continue

        try:
            download_image(image_url, file_path)
            print(f"✅ 저장 완료: {safe_name}.png")
            success += 1
        except Exception as e:
            print(f"❌ 실패: {company_name} / {e}")
            skipped += 1

    print("\n===== 결과 =====")
    print(f"성공: {success}")
    print(f"스킵: {skipped}")


if __name__ == "__main__":
    main()
