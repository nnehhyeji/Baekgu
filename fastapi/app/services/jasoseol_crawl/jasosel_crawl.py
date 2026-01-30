import os
import re
import json
import asyncio
import httpx 
from bs4 import BeautifulSoup
from datetime import datetime, timedelta, timezone
from typing import List
from playwright.async_api import async_playwright
from sqlalchemy.orm import Session
from sqlalchemy import and_
from app.database import SessionLocal
from app import models
from app.services.jasoseol_crawl.recruit_ocr import process_ocr_analysis

# ==============================
# 유틸 & 설정
# ==============================
KST_OFFSET = timedelta(hours=9)
RECRUIT_IMG_DIR = os.getenv("RECRUIT_IMG_DIR", "./images")
os.makedirs(RECRUIT_IMG_DIR, exist_ok=True)

def today_kst() -> datetime:
    return (datetime.now(timezone.utc) + KST_OFFSET).replace(hour=0, minute=0, second=0, microsecond=0)

def max_end_date() -> datetime:
    return datetime(2029, 12, 31, 23, 59)

def parse_kst(raw: str | None) -> datetime | None:
    return datetime.strptime(raw, "%Y년 %m월 %d일 %H:%M") if raw else None

def to_iso(dt: datetime | None) -> str | None:
    return dt.isoformat() if dt else None

def normalize_text(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip() if text else ""

# [Async] 이미지 다운로드
async def download_recruit_image(client: httpx.AsyncClient, url: str, rid: str) -> str:
    if not url: return ""
    try:
        file_name = f"{rid}.png"
        save_path = os.path.join(RECRUIT_IMG_DIR, file_name)
        if not os.path.exists(save_path):
            res = await client.get(url, timeout=10) 
            res.raise_for_status()
            with open(save_path, "wb") as f:
                f.write(res.content)
        return file_name
    except Exception as e:
        print(f"⚠️ 이미지 다운로드 실패 ({rid}: {e})")
        return ""

# ==============================
# Playwright 관련 (Async)
# ==============================
async def has_meaningful_text_in_html_container(page) -> bool:
    container = page.locator("div.html-container")
    if await container.count() == 0:
        return False
    
    text_blocks = container.locator("div:not(:has(img))")
    count = await text_blocks.count()
    meaningful_count = 0
    
    for i in range(count):
        text = await text_blocks.nth(i).inner_text()
        text = text.strip()
        if len(text) < 30: continue
        if any(keyword in text for keyword in ["자격", "업무", "우대", "요건", "지원", "근무", "전형", "확인"]):
            meaningful_count += 1
        if meaningful_count >= 2:
            return True
    return False

async def crawl_employment_questions(page) -> List[dict]:
    questions = []
    items = page.locator("li:has(button:text('자소서 문항 보기'))")
    count = await items.count()
    
    for i in range(count):
        item = items.nth(i)
        try:
            spans = item.locator("span")
            divs = item.locator("div")
            career_raw = await spans.nth(0).inner_text()
            career_list = [t.strip() for t in career_raw.split("/") if t.strip()]
            job_raw = await divs.nth(1).inner_text()
            job_role = job_raw.split("\n")[1] if "\n" in job_raw else job_raw
        except:
            career_list, job_role = [], ""

        button = item.locator("button:text('자소서 문항 보기')")
        if await button.count() == 0: continue

        try:
            async with page.expect_response("**/employment/employment_question.json") as res_info:
                await button.hover()
            
            res = await res_info.value
            res_json = await res.json()
            
            q_list = [
                {
                    "question_content": normalize_text(q.get("question")),
                    "question_number": q.get("number"),
                    "max_chars": q.get("total_count"),
                }
                for q in res_json.get("employment_question", [])
            ]
        except:
            q_list = []

        questions.append({
            "career_type": career_list,
            "job_role": job_role.strip(),
            "question_text": q_list
        })
        await asyncio.sleep(0.2) 
    return questions

# ==============================
# 데이터 저장 및 매핑 (동기 유지)
# ==============================
def map_company_type(raw_text: str) -> str:
    if not raw_text: return "OTHER"
    if "대기업" in raw_text: return "LARGE_ENTERPRISE"
    elif "중견" in raw_text: return "MID_SIZED_COMPANY"
    elif "공기업" in raw_text or "공공기관" in raw_text: return "PUBLIC_INSTITUTION"
    return "OTHER"

def map_career_type(career_list: list) -> str:
    if not career_list: return "ENTRY_LEVEL"
    combined = "".join(career_list)
    if "인턴" in combined: return "INTERN"
    elif "경력" in combined: return "EXPERIENCED"
    elif "계약" in combined: return "CONTRACT"
    elif "교육" in combined: return "TRAINING"
    return "ENTRY_LEVEL"

def save_to_db(recruit_list: list):
    """
    수집된 데이터를 DB에 일괄 저장
    """
    db: Session = SessionLocal()
    try:
        new_count = 0
        skip_count = 0
        for item in recruit_list:
            target_id = int(item["jasoseol_id"])
            target_title = item.get("job_role", "기타 직무")
            
            exists = db.query(models.JobPosting).filter(
                and_(models.JobPosting.jasoseol_id == target_id, models.JobPosting.job_role == target_title)
            ).first()
            
            if exists:
                skip_count += 1
                continue
            
            # 데이터 가공
            start_dt = datetime.fromisoformat(item["employment_start_date"]) if item["employment_start_date"] else None
            end_dt = datetime.fromisoformat(item["employment_end_date"]) if item["employment_end_date"] else None
            c_type = map_company_type(item.get("company_type"))
            career_val = map_career_type(item.get("question_career_type", []))

            # JobPosting 생성
            new_posting = models.JobPosting(
                jasoseol_id=target_id,
                company_name=item["company_name"],
                company_image=item["company_image"] or "",
                recruit_title=item["recruit_title"],
                job_role=target_title,
                company_type=c_type,
                career_type=career_val,
                detail_url=item["detail_url"],
                career_site_url=item["career_site_url"] or item["detail_url"],
                recruit_image=item["recruit_image"] or "",
                employment_type=item["employment_type"],
                employment_start_date=start_dt,
                employment_end_date=end_dt,
                view_count=0
            )
            db.add(new_posting)
            db.flush()
            
            # OCR 데이터 저장
            if item.get("ocr_result"):
                ocr = item["ocr_result"]
                job_groups = ocr.get("job_groups", [])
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

            # 자소서 문항 저장
            for q in item.get("question_text", []):
                db.add(models.PostingQuestion(
                    posting_id=new_posting.id,
                    question_text=q["question_content"],
                    max_chars=q.get("max_chars")
                ))

            new_count += 1
            
        db.commit()
        print(f"✅ DB 연동 완료 - 신규: {new_count}, 중복: {skip_count}")
    except Exception as e:
        db.rollback()
        print(f"❌ DB 저장 오류: {e}")
    finally:
        db.close()

# ==============================
# [Async] 메인 크롤링 함수
# ==============================
async def run_recruit_crawl() -> str:
    BASE_URL = "https://jasoseol.com/search"
    DETAIL_BASE_URL = "https://jasoseol.com/recruit"
    DUTY_IDS = "160,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182"
    HEADERS = {"User-Agent": "Mozilla/5.0"}
    
    recruit_map = {}
    page_num = 1
    
    # -------------------------------
    # 1. 리스트 페이지 수집 (httpx)
    # -------------------------------
    print("▶️ 리스트 페이지 수집 시작...")
    async with httpx.AsyncClient(headers=HEADERS) as client:
        while True:
            params = {"page": page_num, "dutyGroupIds": DUTY_IDS, "excludeClosed": "true"}
            try:
                res = await client.get(BASE_URL, params=params)
                res.raise_for_status()
                
                soup = BeautifulSoup(res.text, "html.parser")
                cards = soup.select('a[href^="/recruit/"]')
                if not cards: break
                
                for a in cards:
                    rid_match = re.search(r"/recruit/(\d+)", a["href"])
                    if not rid_match: continue
                    rid = rid_match.group(1)
                    
                    card = a.find("div", recursive=False)
                    if not card: continue

                    logo = None
                    img = card.find("img", alt=re.compile("로고"))
                    if img: logo = img.get("src")
                    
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
                
                print(f"📄 리스트 {page_num}페이지 완료 (누적 {len(recruit_map)}건)")
                page_num += 1
                await asyncio.sleep(0.3)
            except Exception as e:
                print(f"⚠️ 리스트 크롤링 중 에러 (Page {page_num}): {e}")
                break

    # -------------------------------
    # 2. 상세 페이지 수집 (Playwright Async)
    # -------------------------------
    final_list = []
    ocr_cache = {} # OCR 중복 방지 캐시
    
    print(f"▶️ 상세 페이지 수집 시작 (총 {len(recruit_map)}건)")
    
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=True,
            args=["--disable-dev-shm-usage", "--no-sandbox"]
        )
        # 봇 탐지 방지용 User-Agent 설정
        context = await browser.new_context(user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64)")
        page = await context.new_page()
        
        # 상세 페이지 내 HTTP 요청용 클라이언트 (이미지 다운 등)
        async with httpx.AsyncClient(headers=HEADERS) as http_client:
            for rid, base in recruit_map.items():
                # DB 중복 체크 (DB는 동기지만 빠르므로 여기서 수행)
                db = SessionLocal()
                # 문항까지 다 있는 완전한 데이터인지 확인
                is_complete = db.query(models.JobPosting).filter(
                    models.JobPosting.jasoseol_id == int(rid)
                ).join(models.PostingQuestion, models.JobPosting.id == models.PostingQuestion.posting_id).first()
                db.close()
                
                if is_complete:
                    print(f"⏭️ [완전 중복] ID {rid}: 스킵")
                    continue
                
                print(f"➡️ 상세 처리 중: {rid}")
                
                try:
                    # 1. Playwright로 문항 수집
                    try:
                        await page.goto(base["detail_url"], wait_until="domcontentloaded", timeout=15000)
                        await page.wait_for_selector("div.html-container", timeout=5000)
                    except:
                        # 타임아웃 등 로딩 실패시 다음으로
                        continue

                    # 의미 있는 텍스트가 이미 있으면(이미지 공고가 아니면) 패스하는 로직
                    if await has_meaningful_text_in_html_container(page):
                        print(f"⏩ 텍스트 공고라 OCR 스킵: {rid}")
                        continue

                    questions = await crawl_employment_questions(page)
                    
                    # 2. httpx로 상세 페이지 HTML 파싱 (이미지, 링크, 날짜 정보)
                    res = await http_client.get(base["detail_url"], timeout=10)
                    soup = BeautifulSoup(res.text, "html.parser")
                    
                    # 채용 사이트 URL
                    career_site_url = None
                    for a_tag in soup.find_all("a", href=True):
                        btn = a_tag.find("button")
                        if btn and btn.get_text(strip=True) == "채용 사이트":
                            career_site_url = a_tag["href"]
                            break
                    
                    # JSON-LD에서 이미지 URL 추출
                    recruit_image_url = None
                    for tag in soup.find_all("script", type="application/ld+json"):
                        if not tag.string: continue
                        try:
                            data = json.loads(tag.string)
                            for node in data.get("@graph", []):
                                if node.get("@type") == "ImageObject":
                                    recruit_image_url = node.get("url")
                                    break
                        except: continue
                        if recruit_image_url: break
                    
                    # 고용 형태 및 날짜 파싱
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
                    
                    # 3. OCR 처리 (Async)
                    ocr_res = None
                    # OCR 캐싱 로직
                    if rid in ocr_cache:
                        print(f"♻️ [OCR] 캐시 사용: {rid}")
                        saved_name = ocr_cache[rid]["file_name"]
                        ocr_res = ocr_cache[rid]["result"]
                    else:
                        if recruit_image_url:
                            print(f"🔍 [OCR] 신규 분석: {rid}")
                            saved_name = await download_recruit_image(http_client, recruit_image_url, rid)
                            if saved_name:
                                full_path = os.path.join(RECRUIT_IMG_DIR, saved_name)
                                # 비동기 OCR 함수 호출
                                ocr_res = await process_ocr_analysis(full_path)
                                ocr_cache[rid] = {"file_name": saved_name, "result": ocr_res}
                            else:
                                saved_name = ""
                                ocr_cache[rid] = {"file_name": "", "result": None}
                        else:
                            saved_name = ""
                            ocr_cache[rid] = {"file_name": "", "result": None}

                    # 4. 결과 리스트에 추가
                    for q_set in questions:
                        final_list.append({
                            **base,
                            "jasoseol_id": rid,
                            "career_site_url": career_site_url,
                            "recruit_image": saved_name,
                            "ocr_result": ocr_res,
                            "employment_type": employment_type,
                            "employment_start_date": to_iso(start_date),
                            "employment_end_date": to_iso(end_date),
                            "job_role": q_set.get("job_role"),
                            "question_career_type": q_set.get("career_type"),
                            "question_text": q_set.get("question_text")
                        })
                    
                    await asyncio.sleep(0.3)
                    
                except Exception as e:
                    print(f"❌ Error Detail {rid}: {e}")
                    continue
        
        await browser.close()

    # -------------------------------
    # 3. DB 저장 (한 번에 수행)
    # -------------------------------
    if final_list:
        save_to_db(final_list)
    
    # JSON 파일 저장 (선택 사항)
    today_str = today_kst().strftime("%Y%m%d")
    output_dir = os.getenv("BASE_DIR", "./output")
    os.makedirs(output_dir, exist_ok=True)
    output_path = os.path.join(output_dir, f"recruit_full_data_{today_str}.json")
    
    return output_path