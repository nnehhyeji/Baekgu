import requests
from bs4 import BeautifulSoup
import re
import json
import time
import os
from datetime import datetime, timedelta, timezone
from playwright.sync_api import sync_playwright

# -------------------------------
# 0️⃣ 기본 설정
# -------------------------------
HEADERS = {"User-Agent": "Mozilla/5.0"}
BASE_URL = "https://jasoseol.com/search"
DETAIL_BASE_URL = "https://jasoseol.com/recruit"
DUTY_IDS = "160,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182"

OUTPUT_DIR = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\job_employee_crawl"
os.makedirs(OUTPUT_DIR, exist_ok=True)

KST_OFFSET = timedelta(hours=9)

# /r /n 등 줄바꿈 문자 정제
def normalize_text(text: str) -> str:
    if not text:
        return ""
    return re.sub(r"\s+", " ", text).strip()

# -------------------------------
# 날짜 유틸
# -------------------------------
def today_kst():
    return (datetime.now(timezone.utc) + KST_OFFSET).replace(
        hour=0, minute=0, second=0, microsecond=0
    )

def max_end_date():
    return datetime(2029, 12, 31, 23, 59)

def parse_kst(raw: str | None):
    if not raw:
        return None
    dt = datetime.strptime(raw, "%Y년 %m월 %d일 %H:%M")
    return dt

def to_iso(dt: datetime | None):
    return dt.isoformat() if dt else None



# -------------------------------
# 1️⃣ 리스트 페이지: 공고 ID + 기업형태 + 경력
# -------------------------------
recruit_map = {}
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

    if "search" not in res.url:
        break

    cards = soup.select('a[href^="/recruit/"]')
    if not cards:
        break

    new_count = 0

    for a in cards:
        rid_match = re.search(r"/recruit/(\d+)", a["href"])
        if not rid_match:
            continue

        rid = rid_match.group(1)
        card = a.find("div", recursive=False)
        if not card:
            continue

        # 회사 로고
        logo = None
        img = card.find("img", alt=re.compile("로고"))
        if img:
            logo = img.get("src")

        # 회사명
        company_name = None
        tag = card.find("h5")
        if tag:
            company_name = tag.get_text(strip=True)

        # 공고 제목
        title = None
        tag = card.find("h4")
        if tag:
            title = tag.get_text(strip=True)

        # 직무
        job_title = None
        tag = card.find("div", class_=re.compile("body5"))
        if tag:
            job_title = tag.get_text(strip=True)

        # 기업형태 / 경력
        company_type = None
        career_type = []

        type_blocks = card.select('div[data-sentry-component="CompanyEmploymentType"]')
        for block in type_blocks:
            rows = block.find_all("span", recursive=False)
            if len(rows) < 2:
                continue

            company_type = rows[0].get_text(strip=True)
            raw = rows[1].get_text(strip=True)
            career_type = [t.strip() for t in re.split(r"[,/·]", raw) if t.strip()]
            break      

        if rid not in recruit_map:
            recruit_map[rid] = {
                "company_name": company_name,
                "company_image": logo,
                "job_title": job_title,
                "recruit_title": title,
                "company_type": company_type,
                "career_type": career_type,
                "detail_url": f"{DETAIL_BASE_URL}/{rid}"
            }
            new_count += 1
           
    if new_count == 0:
        break

    print(f"✅ {page}페이지 완료 | 누적 {len(recruit_map)}")
    page += 1
    time.sleep(0.3)

# -------------------------------
# 2️⃣ 상세 페이지 크롤링
# -------------------------------

# 텍스트 공고인지 확인
def has_meaningful_text_in_html_container(page) -> bool:
    container = page.locator("div.html-container")

    if container.count() == 0:
        return False  # 컨테이너 없으면 텍스트 공고 아님

    # img 제외한 div들 중 텍스트 수집
    text_blocks = container.locator("div:not(:has(img))")

    meaningful_count = 0

    for i in range(text_blocks.count()):
        text = text_blocks.nth(i).inner_text().strip()

        # 너무 짧은 텍스트는 제외 (제목, 회사명 등)
        if len(text) < 30:
            continue

        # bullet / 문장 형태면 카운트
        if any(keyword in text for keyword in [
            "자격", "업무", "우대", "요건", "지원", "근무", "전형", "확인"
        ]):
            meaningful_count += 1

        if meaningful_count >= 2:
            return True  # ❌ 텍스트 공고

    return False

# 자소서 문항 크롤링 함수
def crawl_employment_questions(page):
    questions = []

    items = page.locator("li:has(button:text('자소서 문항 보기'))")
    count = items.count()

    for i in range(count):
        item = items.nth(i)

        # 직군 / 직무
        try:
            spans = item.locator("span")
            divs = item.locator("div")

            job_title_raw = spans.nth(0).inner_text()
            job_title = [t.strip() for t in job_title_raw.split("/") if t.strip()]

            job_role_raw = divs.nth(1).inner_text()
            job_role = job_role_raw.split("\n")[1] if "\n" in job_role_raw else job_role_raw
        except:
            job_title, job_role = [], ""

        button = item.locator("button:text('자소서 문항 보기')")
        if button.count() == 0:
            continue

        try:
            with page.expect_response("**/employment/employment_question.json") as res_info:
                button.hover()

            res_json = res_info.value.json()

            employment_question = [
                {
                    "question_content": normalize_text(q.get("question")),
                    "question_number": q.get("number"),
                    "max_chars": q.get("total_count"),
                }
                for q in res_json.get("employment_question", [])
            ]

        except:
            employment_question = []

        questions.append({
            "question_career_type": job_title,
            "job_role": job_role,
            "question_text": employment_question
        })

        time.sleep(0.2)

    return questions

final_recruit_map = {}
idx = 1
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    for rid, base in recruit_map.items():
        detail_url = base["detail_url"]
        print(f"➡️ 상세 처리 중: {rid}")

        career_site_url = None
        recruit_image = None

        # ✅ playwright로 먼저 진입
        try:
            page.goto(detail_url, wait_until="domcontentloaded", timeout=15000)
            page.wait_for_selector("div.html-container", timeout=8000)
        except:
            print("⚠️ playwright 로딩 실패 → 스킵")
            continue

        # 🔴 텍스트 공고면 페이지 자체 스킵
        if has_meaningful_text_in_html_container(page):
            print("❌ 텍스트 기반 공고 → 페이지 스킵")
            continue


        # 자소서 문항 
        employment_questions = crawl_employment_questions(page)

        try:
            res = requests.get(detail_url, headers=HEADERS, timeout=10)
            res.raise_for_status()
            soup = BeautifulSoup(res.text, "html.parser")

            # -------------------------------
            # 채용 사이트 URL
            # -------------------------------
            for a in soup.find_all("a", href=True):
                btn = a.find("button")
                if btn and btn.get_text(strip=True) == "채용 사이트":
                    career_site_url = a["href"]
                    break

            # -------------------------------
            # 채용 이미지 (ld+json)
            # -------------------------------
            for tag in soup.find_all("script", type="application/ld+json"):
                if not tag.string:
                    continue

                try:
                    data = json.loads(tag.string)
                except json.JSONDecodeError:
                    continue

                for node in data.get("@graph", []):
                    if node.get("@type") == "ImageObject":
                        recruit_image = node.get("url")
                        break

                if recruit_image:
                    break
            
            # -------------------------------
            # 공고 기간
            # -------------------------------
            employment_type = "DATE"
            start_date = None
            end_date = None

            if soup.find("span", class_="text-red-600", string=lambda t: t and "채용 시 마감" in t):
                employment_type = "UNTIL_FILLED"
                start_date = today_kst()
                end_date = max_end_date()
            else:
                date_box = soup.find("div", class_="flex gap-[4px] mb-[20px] body5")
                if date_box:
                    dates = [
                        s.get_text(strip=True)
                        for s in date_box.find_all("span", class_="text-gray-700")
                        if "년" in s.get_text()
                    ]
                    if len(dates) >= 2:
                        start_date = parse_kst(dates[0])
                        end_date = parse_kst(dates[1])
                    else:
                        employment_type = "UNKNOWN"

            # -------------------------------
            # 리스트 + 상세 데이터 병합
            # -------------------------------
            final_recruit_map[rid] = {
                **base,
                "career_site_url": career_site_url,
                "recruit_image": recruit_image,
                "employment_type": employment_type,
                "employment_start_date": to_iso(start_date),
                "employment_end_date": to_iso(end_date),
                "employment_questions": employment_questions
            }


            print(f"{idx}번 ✅ 완료")
            idx += 1
            time.sleep(0.3)

        except Exception as e:
            print(f"   ❌ 오류: {e}")

# -------------------------------
# 3️⃣ JSON 저장
# -------------------------------
today_str = today_kst().strftime("%Y%m%d")
total = len(recruit_map)
saved = len(final_recruit_map)

output_path = os.path.join(
    OUTPUT_DIR, f"recruit_full_data_optimized_{today_str}.json"
)

with open(output_path, "w", encoding="utf-8") as f:
    json.dump(final_recruit_map, f, ensure_ascii=False, indent=2)

print(f"\n💾 저장 완료: {output_path}")
print(f"📊 전체 공고: {total}건 / 저장 성공: {saved}건 / 스킵: {total - saved}건")