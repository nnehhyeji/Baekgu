import requests
from bs4 import BeautifulSoup
import re
import json
import time
import os

# -------------------------------
# 0️⃣ 기본 설정
# -------------------------------
HEADERS = {"User-Agent": "Mozilla/5.0"}
BASE_URL = "https://jasoseol.com/search"
DUTY_IDS = "160,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182"

OUTPUT_DIR = "output"
os.makedirs(OUTPUT_DIR, exist_ok=True)

# -------------------------------
# 1️⃣ 페이지별 공고 ID 수집
# -------------------------------
recruit_ids = set()
page = 1

while True:
    params = {
        "page": page,
        "dutyGroupIds": DUTY_IDS,
        "excludeClosed": "true"
    }

    res = requests.get(BASE_URL, headers=HEADERS, params=params)
    res.raise_for_status()
    soup = BeautifulSoup(res.text, "html.parser")

    # URL이 변경되면 종료
    if "search?" not in res.url:
        print(f"URL이 바뀌어 종료합니다: {res.url}")
        break

    # 공고 ID 수집
    new_ids = set()
    for a in soup.find_all("a", href=True):
        match = re.match(r"^/recruit/(\d+)$", a["href"])
        if match:
            new_ids.add(match.group(1))

    if not new_ids:
        print("더 이상 공고가 없어 종료합니다.")
        break

    recruit_ids.update(new_ids)
    print(f"✅ {page}페이지 수집 완료, 총 {len(recruit_ids)}개 공고")
    page += 1
    time.sleep(0.3)

print(f"\n총 수집된 채용공고 ID 수: {len(recruit_ids)}")

# -------------------------------
# 2️⃣ 각 공고 상세 페이지 데이터 수집
# -------------------------------
recruit_data_map = {}

for rid in recruit_ids:
    detail_url = f"https://jasoseol.com/recruit/{rid}"
    print(f"➡️ 공고 처리 중: {detail_url}")

    try:
        res = requests.get(detail_url, headers=HEADERS, timeout=10)
        res.raise_for_status()
        soup = BeautifulSoup(res.text, "html.parser")

        # -------------------------------
        # 2-1️⃣ 회사 아이콘
        company_img_tag = soup.find("div", class_="w-[36px] h-[36px] flex items-center justify-center")
        if company_img_tag:
            img_tag = company_img_tag.find("img")
            company_image = img_tag.get("src") if img_tag else None
        else:
            company_image = None

        # -------------------------------
        # 2-2️⃣ 회사 이름
        company_name_tag = soup.find("h2", class_="ml-3 header6 text-gray-900")
        company_name = company_name_tag.text.strip() if company_name_tag else None

        # -------------------------------
        # 2-3️⃣ 직무
        job_title_tag = soup.find("h1", class_="header4 text-gray-900 mb-[4px]")
        job_title = job_title_tag.text.strip() if job_title_tag else None

        # -------------------------------
        # 2-4️⃣ 채용공고 이미지 (ld+json)
        json_ld_tags = soup.find_all("script", type="application/ld+json")
        recruit_image = None
        for tag in json_ld_tags:
            if not tag.string:
                continue
            data = json.loads(tag.string)
            graph = data.get("@graph", [])
            for node in graph:
                if node.get("@type") == "ImageObject":
                    recruit_image = node.get("url")
                    break
            if recruit_image:
                break

        # -------------------------------
        # -------------------------------
        # 2-5️⃣ 채용 홈페이지 URL
        # -------------------------------        
        career_site_url = None        

        # 모든 <a> 태그 순회
        for a_tag in soup.find_all("a", href=True):
            button = a_tag.find("button")
            if button and button.get_text(strip=True) == "채용 사이트":
                career_site_url = a_tag["href"]
                break
        # 저장
        recruit_data_map[rid] = {
            "company_name": company_name,
            "company_image": company_image,
            "job_title": job_title,
            "recruit_image": recruit_image,
            "career_site_url": career_site_url,
            "detail_url": detail_url
        }

        print(f"   ✅ 데이터 수집 완료")

        # 서버 부담 방지
        time.sleep(0.3)

    except Exception as e:
        print(f"   ❌ 오류 발생: {e}")

# -------------------------------
# 3️⃣ JSON 저장
# -------------------------------
output_path = os.path.join(OUTPUT_DIR, "recruit_full_data_all_pages.json")
with open(output_path, "w", encoding="utf-8") as f:
    json.dump(recruit_data_map, f, ensure_ascii=False, indent=2)

print(f"\n💾 결과 JSON 저장 완료: {output_path}")
