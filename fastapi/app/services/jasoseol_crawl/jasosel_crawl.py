import os
import re
import json
import time
import requests
from bs4 import BeautifulSoup
from datetime import datetime, timedelta, timezone
from pydantic import BaseModel
from typing import List, Optional
from playwright.sync_api import sync_playwright
from dotenv import load_dotenv
from sqlalchemy.orm import Session
from sqlalchemy import and_
from datetime import datetime
from app.database import SessionLocal
from app import models
from app.services.jasoseol_crawl.recruit_ocr import process_ocr_analysis

load_dotenv()

# ==============================
# 유틸 함수
# ==============================
KST_OFFSET = timedelta(hours=9)

# 이미지 다운 함수
RECRUIT_IMG_DIR = os.getenv("RECRUIT_IMG_DIR")
os.makedirs(RECRUIT_IMG_DIR, exist_ok=True)
def download_recruit_image(url: str, rid: str) -> str:
    """
    이미지를 다운로드하고 저장된 상대 경로를 반환합니다.
    """
    if not url:
        return ""
    
    try:
        # 파일명 정제: 기업명_ID.png        
        file_name = f"{rid}.png"
        save_path = os.path.join(RECRUIT_IMG_DIR, file_name)

        # 이미 존재하면 다운로드 스킵
        if not os.path.exists(save_path):
            headers = {"User-Agent": "Mozilla/5.0"}
            res = requests.get(url, headers=headers, timeout=10)
            res.raise_for_status()
            with open(save_path, "wb") as f:
                f.write(res.content)
        
        # DB에는 나중에 웹에서 접근 가능한 경로만 저장
        return file_name 
    except Exception as e:
        print(f"⚠️ 이미지 다운로드 실패 ({rid}: {e}")
        return ""

def normalize_text(text: str) -> str:
    if not text:
        return ""
    return re.sub(r"\s+", " ", text).strip()

def today_kst() -> datetime:
    return (datetime.now(timezone.utc) + KST_OFFSET).replace(
        hour=0, minute=0, second=0, microsecond=0
    )

def max_end_date() -> datetime:
    return datetime(2029, 12, 31, 23, 59)

def parse_kst(raw: str | None) -> datetime | None:
    if not raw:
        return None
    return datetime.strptime(raw, "%Y년 %m월 %d일 %H:%M")

def to_iso(dt: datetime | None) -> str | None:
    return dt.isoformat() if dt else None

# ==============================
# Playwright 기반 상세 페이지 처리
# ==============================
def has_meaningful_text_in_html_container(page) -> bool:
    container = page.locator("div.html-container")
    if container.count() == 0:
        return False

    text_blocks = container.locator("div:not(:has(img))")
    meaningful_count = 0
    for i in range(text_blocks.count()):
        text = text_blocks.nth(i).inner_text().strip()
        if len(text) < 30:
            continue
        if any(keyword in text for keyword in [
            "자격", "업무", "우대", "요건", "지원", "근무", "전형", "확인"
        ]):
            meaningful_count += 1
        if meaningful_count >= 2:
            return True  
    return False

def crawl_employment_questions(page) -> List[dict]:
    questions = []
    items = page.locator("li:has(button:text('자소서 문항 보기'))")
    for i in range(items.count()):
        item = items.nth(i)
        try:
            spans = item.locator("span")
            divs = item.locator("div")
            career_type_raw = spans.nth(0).inner_text()
            career_type_list = [t.strip() for t in career_type_raw.split("/") if t.strip()]
            job_title_raw = divs.nth(1).inner_text()
            job_title = job_title_raw.split("\n")[1] if "\n" in job_title_raw else job_title_raw
        except:
            career_type_list, job_title = [], ""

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
            "career_type": career_type_list,
            "job_title": job_title.strip(),
            "question_text": employment_question
        })
        time.sleep(0.2)
    return questions

# 기업 타입 db에 맞추기
def map_company_type(raw_text: str) -> str:
    if not raw_text:
        return "OTHER"
    if "대기업" in raw_text:
        return "LARGE_ENTERPRISE"
    elif "중견" in raw_text:
        return "MID_SIZED_COMPANY"
    elif "공기업" in raw_text or "공공기관" in raw_text:
        return "PUBLIC_INSTITUTION"
    else:
        return "OTHER"

# 경력 타입 db에 맞추기
def map_career_type(career_list: list) -> str:
    """
    크롤링 데이터(한글 리스트) -> Spring CareerType Enum(영문)
    """
    if not career_list:
        return "ENTRY_LEVEL" # 기본값: 신입
    
    combined = "".join(career_list)
    if "인턴" in combined:
        return "INTERN"
    elif "경력" in combined:
        return "EXPERIENCED"
    elif "계약" in combined:
        return "CONTRACT"
    elif "교육" in combined:
        return "TRAINING"
    else:
        return "ENTRY_LEVEL" # 신입 등 그 외

def save_to_db(recruit_list: list):
    db: Session = SessionLocal()
    try:
        new_count = 0
        skip_count = 0
        
        # 한 번의 크롤링 세션 동안 동일한 rid에 대해 OCR 처리를 한 번만 하기 위한 캐시
        # (save_to_db 내부에서 이미 들어온 ocr_result를 관리)
        processed_ocr_rids = {}

        for item in recruit_list:
            # 1. 중복 체크
            target_jasoseol_id = int(item["jasoseol_id"])
            target_title = item.get("job_title", "기타 직무")

            existing_post = db.query(models.JobPosting).filter(
                and_(
                    models.JobPosting.jasoseol_id == target_jasoseol_id,
                    models.JobPosting.job_title == target_title
                )
            ).first()

            if existing_post:
                skip_count += 1
                continue

            # 2. 데이터 가공 (날짜, Enum 등)
            start_dt = datetime.fromisoformat(item["employment_start_date"]) if item["employment_start_date"] else None
            end_dt = datetime.fromisoformat(item["employment_end_date"]) if item["employment_end_date"] else None
            c_type = map_company_type(item.get("company_type"))
            career_val = map_career_type(item.get("question_career_type", []))

            # 3. JobPosting 저장
            new_posting = models.JobPosting(
                jasoseol_id=target_jasoseol_id,
                company_name=item["company_name"],
                company_image=item["company_image"] or "",
                recruit_title=item["recruit_title"],
                job_title=target_title,
                company_type=c_type,
                career_type=career_val,
                detail_url=item["detail_url"],
                career_site_url=item["career_site_url"] or item["detail_url"],
                recruit_image=item["recruit_image"] or "",
                employment_type=item["employment_type"], 
                employment_start_date=start_dt,
                employment_end_date=end_dt,
                company_analysis="", 
                view_count=0
            )

            db.add(new_posting)
            db.flush() # new_posting.id 확보

            # 4. JobPostingOCR 저장 (같은 rid면 동일한 분석값 입력)
            if item.get("ocr_result"):
                ocr = item["ocr_result"]
                job_groups = ocr.get("job_groups", [])
                
                # 여러 직무 정보가 있더라도, 기획하신 대로 모든 직무(job_title)에 대해 
                # 해당 공고 이미지의 전체 분석 내용을 동일하게 매핑합니다.
                # (보통 이미지 한 장에 모든 정보가 담겨 있으므로 전체 내용을 저장하는 것이 안전함)
                main_group = job_groups[0] if job_groups else {}

                new_ocr = models.JobPostingOCR(
                    job_posting_id=new_posting.id,
                    company_name=ocr.get("company_name") or item["company_name"],
                    career_level=main_group.get("career_level"),
                    employment_type=main_group.get("employment_type"),
                    category=main_group.get("category"),
                    job_title=main_group.get("job_title") or target_title,
                    location=main_group.get("location"),
                    main_tasks=main_group.get("main_tasks", []),
                    required_skills=main_group.get("required_skills", []),
                    qualifications=main_group.get("qualifications", []),
                    preferred=main_group.get("preferred", [])
                )
                db.add(new_ocr)

            # 5. PostingQuestion 저장
            for q in item.get("question_text", []):
                new_question = models.PostingQuestion(
                    posting_id=new_posting.id,
                    question_text=q["question_content"],
                    max_chars=q.get("max_chars")
                )
                db.add(new_question)
            
            new_count += 1

        db.commit()
        print(f"✅ DB 연동 완료 - 신규: {new_count}건, 중복 스킵: {skip_count}건")

    except Exception as e:
        db.rollback()
        print(f"❌ DB 저장 오류: {e}")
    finally:
        db.close()

# ==============================
# 메인 크롤링 함수
# ==============================
def run_recruit_crawl() -> str:
    BASE_URL = "https://jasoseol.com/search"
    DETAIL_BASE_URL = "https://jasoseol.com/recruit"
    DUTY_IDS = "160,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182"
    HEADERS = {"User-Agent": "Mozilla/5.0"}

    recruit_map = {}
    page = 1

    # -------------------------------
    # 1️⃣ 리스트 페이지 크롤링
    # -------------------------------
    while True:
        params = {
            "page": page,
            "dutyGroupIds": DUTY_IDS,
            "excludeClosed": "true"
        }
        res = requests.get(BASE_URL, headers=HEADERS, params=params)
        res.raise_for_status()
        soup = BeautifulSoup(res.text, "html.parser")
        cards = soup.select('a[href^="/recruit/"]')
        if not cards:
            break

        for a in cards:
            rid_match = re.search(r"/recruit/(\d+)", a["href"])
            if not rid_match:
                continue
            rid = rid_match.group(1)
            card = a.find("div", recursive=False)
            if not card:
                continue

            logo = None
            img = card.find("img", alt=re.compile("로고"))
            if img:
                logo = img.get("src")
            company_name = card.find("h5").get_text(strip=True) if card.find("h5") else None
            title = card.find("h4").get_text(strip=True) if card.find("h4") else None
            company_type = None
            type_blocks = card.select('div[data-sentry-component="CompanyEmploymentType"]')
            for block in type_blocks:
                rows = block.find_all("span", recursive=False)
                if len(rows) >= 2:
                    company_type = rows[0].get_text(strip=True)
                    break
            if rid not in recruit_map:
                recruit_map[rid] = {
                    "company_name": company_name,
                    "company_image": logo,
                    "recruit_title": title,
                    "company_type": company_type,
                    "detail_url": f"{DETAIL_BASE_URL}/{rid}"
                }
            break                  
        page += 1
        time.sleep(0.3)

    # -------------------------------
    # 2️⃣ 상세 페이지 크롤링
    # -------------------------------
    final_recruit_list = []
    ocr_cache = {}
    idx = 1
    db: Session = SessionLocal()
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=[
                "--disable-dev-shm-usage",
                "--no-sandbox"
            ]
        )
        page = browser.new_page()
        for rid, base in recruit_map.items():
            # 상세 페이지 들어가기 전 중복 확인           
            is_complete = db.query(models.JobPosting).filter(
                models.JobPosting.jasoseol_id == int(rid)
            ).join(
                models.PostingQuestion, 
                models.JobPosting.id == models.PostingQuestion.posting_id
            ).first()

            if is_complete:
                print(f"⏭️  [완전 중복] ID {rid}: 문항 데이터까지 이미 존재하여 스킵합니다.")
                continue

            detail_url = base["detail_url"]
            print(f"➡️ 상세 처리 중: {rid}")

            try:
                page.goto(detail_url, wait_until="domcontentloaded", timeout=15000)
                page.wait_for_selector("div.html-container", timeout=8000)
            except:
                continue

            if has_meaningful_text_in_html_container(page):
                continue

            employment_questions = crawl_employment_questions(page)

            try:
                res = requests.get(detail_url, headers=HEADERS, timeout=10)
                res.raise_for_status()
                soup = BeautifulSoup(res.text, "html.parser")

                career_site_url = None
                for a_tag in soup.find_all("a", href=True):
                    btn = a_tag.find("button")
                    if btn and btn.get_text(strip=True) == "채용 사이트":
                        career_site_url = a_tag["href"]
                        break

                recruit_image = None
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
                
                if rid not in ocr_cache:
                    print(f"🔍 [OCR] 신규 ID 분석 시작: {rid}")
                    #  추출된 URL이 있다면 글 번호(rid)로 저장
                    if recruit_image:
                        saved_file_name = download_recruit_image(recruit_image,rid)
                        #  모듈화된 OCR 함수 호출
                        if saved_file_name:
                            full_image_path = os.path.join(RECRUIT_IMG_DIR, saved_file_name)
                            ocr_result = process_ocr_analysis(full_image_path)
                            ocr_cache[rid] = {
                            "file_name": saved_file_name,
                            "result": ocr_result
                        }
                        else:
                            ocr_cache[rid] = {"file_name": "", "result": None}
                    else:
                            ocr_cache[rid] = {"file_name": "", "result": None}
                else:
                    print(f"♻️ [OCR] 기존 분석 결과 사용 (ID: {rid})")
                # 캐사 데이터 사용
                cached_data = ocr_cache[rid]
                saved_file_name = cached_data["file_name"]
                ocr_result = cached_data["result"]

                for q_set in employment_questions:
                    item = {
                        **base,
                        "jasoseol_id": rid,
                        "career_site_url": career_site_url,
                        "recruit_image": saved_file_name,
                        "ocr_result": ocr_result,
                        "employment_type": employment_type,
                        "employment_start_date": to_iso(start_date),
                        "employment_end_date": to_iso(end_date),
                        "job_title": q_set.get("job_title"),
                        "question_career_type": q_set.get("career_type"),
                        "question_text": q_set.get("question_text")
                    }
                    final_recruit_list.append(item)

                idx += 1
                time.sleep(0.3)
            except:
                continue

    # -------------------------------
    # 3️⃣ JSON 저장
    # -------------------------------
    # output_dir = os.getenv("BASE_DIR", "./output")
    # os.makedirs(output_dir, exist_ok=True)
    # today_str = today_kst().strftime("%Y%m%d")
    # output_path = os.path.join(output_dir, f"recruit_full_data_{today_str}.json")
    # with open(output_path, "w", encoding="utf-8") as f:
    #     json.dump(final_recruit_list, f, ensure_ascii=False, indent=2)

    
    # -------------------------------
    # 3️⃣ DB 저장
    # -------------------------------
    save_to_db(final_recruit_list)
    today_str = today_kst().strftime("%Y%m%d")
    output_dir = os.getenv("BASE_DIR", "./output")
    output_path = os.path.join(output_dir, f"recruit_full_data_{today_str}.json")

    return output_path
