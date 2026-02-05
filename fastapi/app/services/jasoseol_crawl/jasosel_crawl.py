import os
import re
import json
import asyncio
import httpx 
from bs4 import BeautifulSoup
from datetime import datetime, timedelta, timezone
from typing import List, Dict, Any
from playwright.async_api import async_playwright
from sqlalchemy.orm import Session
from sqlalchemy import and_
from PIL import Image
from app.database import SessionLocal
from app import models
from app.services.jasoseol_crawl.recruit_ocr import process_ocr_analysis
from app.services.jasoseol_crawl.check_it import is_it_job_role
from loguru import logger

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
        
        # 이미 파일이 있으면 다운로드 스킵 (네트워크 절약)
        if not os.path.exists(save_path):
            res = await client.get(url, timeout=10) 
            res.raise_for_status()
            with open(save_path, "wb") as f:
                f.write(res.content)
        return save_path
    except Exception as e:
        logger.warning(f"⚠️ 이미지 다운로드 실패 ({rid}: {e})")
        return ""

# ==============================
# Playwright 관련 (Async)
# ==============================
async def has_meaningful_text_in_html_container(page) -> bool:
    """HTML 본문에 텍스트가 충분히 있는지 확인 (OCR 필요 여부 판단)"""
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

def is_valid_recruit_image(image_path: str) -> bool:
    """
    이미지 높이를 확인하여 로고(너무 작은 이미지)인지 판별
    True: 채용공고 이미지 (높이 500px 이상)
    False: 로고 또는 아이콘 (높이 500px 미만)
    """
    try:
        with Image.open(image_path) as img:
            width, height = img.size
            if height < 500: # 높이가 500픽셀보다 작으면 로고로 간주
                return False 
            return True
    except:
        return False

async def crawl_employment_questions(page) -> List[dict]:
    """
    [Hover 방식] '자기소개서 쓰기' 버튼에 마우스를 올려
    네트워크로 들어오는 employment_question.json 데이터를 가로채서 수집
    """
    questions = []
    
    # 1. 버튼이 있는 리스트 아이템들 찾기
    items = page.locator("li").filter(has=page.locator("button", has_text=re.compile(r"자소서|자기소개서")))
    count = await items.count()
    
    logger.info(f"   🔎 '자기소개서 쓰기' 버튼 발견: {count}개")

    for i in range(count):
        item = items.nth(i)
        button = item.locator("button").filter(has_text=re.compile(r"자소서|쓰기|보기")).first
        try:
            # 1. 커리어 타입 추출 (["신입", "경력"] 형태)
            # HTML: <span class="...">신입/경력</span>
            career_raw = await item.locator("span").first.inner_text()
            # "/"를 기준으로 나누어 리스트로 변환 (결과: ["신입", "경력"])
            career_list = [t.strip() for t in career_raw.split("/") if t.strip()]

            # 2. 잡롤 추출 (nth(3) 사용)
            # HTML: <div class="...">해외사업-판교본사-영어</div>
            job_role_locator = item.locator("div").nth(3)
            job_role = await job_role_locator.inner_text()
            job_role = job_role.strip()

        except Exception as e:
            career_list, job_role = [], "Unknown Role"
        q_list = []
        
        # ---------------------------------------------------------
        # 🔥 [핵심] 네트워크 인터셉트 로직
        # ---------------------------------------------------------
        try:
            await page.mouse.move(0, 0)
            # 요소가 화면에 보여야 hover가 잘 먹히므로 스크롤
            await button.scroll_into_view_if_needed()

            # "employment_question"이 포함된 URL 응답을 기다림
            async with page.expect_response(
                lambda res: "employment_question" in res.url and res.status == 200,
                timeout=3000 # 3초 내에 응답 없으면 에러 발생 (DOM 파싱이나 Skip으로 넘어감)
            ) as response_info:
                
                # 마우스 호버 발생 (force=True: 가려져 있어도 강제 호버)
                await button.hover(force=True)
            
            # 응답 데이터 확보
            final_response = await response_info.value
            res_json = await final_response.json()
            
            # JSON 파싱
            raw_qs = res_json.get("employment_question", [])
            q_list = [
                {
                    "question_content": normalize_text(q.get("question")),
                    "question_number": q.get("number"),
                    "max_chars": q.get("total_count"),
                }
                for q in raw_qs
            ]
            # print(f"     ✅ JSON 수집 완료: {len(q_list)}문항")

        except Exception as e:
            # 타임아웃(네트워크 요청 안 옴) 등의 경우
            # print(f"     ⚠️ JSON 수집 실패 (DOM 파싱 시도 예정): {e}")
            pass
        
        # ---------------------------------------------------------
        
        # 1. q_list가 비어있으면 저장 안 함
        if not q_list:
            continue

        # 2. "문항이 존재하지 않습니다" 텍스트가 포함되어 있으면 저장 안 함 (Skip)
        # 보통 첫 번째 항목에 메시지가 들어있으므로 첫 번째만 확인해도 충분하지만,
        # 안전하게 리스트 내 어떤 항목이라도 해당 문구가 있으면 제외하도록 설정
        is_invalid = False
        for q in q_list:
            if "자기소개서 문항이 존재하지 않습니다" in q["question_content"]:
                is_invalid = True
                break
        
        if is_invalid:
            logger.info(f"   🚫 [Skip] '문항 없음' 메시지 발견되어 저장하지 않음")
            continue  # questions.append()를 하지 않고 다음 루프로 넘어감

        # ---------------------------------------------------------

        # 데이터가 유효할 때만 결과 리스트에 추가
        questions.append({
            "career_type": career_list,
            "job_role": job_role,
            "question_text": q_list
        })
        # 다음 버튼 호버를 위해 마우스를 잠시 치워줌 (중복 이벤트 방지)
        await page.mouse.move(0, 0)
        await asyncio.sleep(0.3)

    return questions

# ==============================
# 데이터 매핑 유틸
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

# ==============================
# 단건 데이터 즉시 저장 함수
# ==============================
async def save_posting(item: Dict[str, Any]):
    """
    크롤링된 1개의 상세 데이터를 DB에 즉시 저장
    """
    # 자소서 문항 없으면 스킵
    if not item.get("question_text"):
        logger.info(f"⏩ [Skip] {item.get('company_name')} - 자소서 문항 없음 (DB 저장 안 함)")
        return
    # it 관련 직무 아니면 스킵
    it_job = await is_it_job_role(item.get("job_role"))
    if not it_job:
        logger.info(f"⏩ [Skip] {item.get('job_role')} - IT 관련 직무 아님 (DB 저장 안 함)")
        return
    
    db: Session = SessionLocal()
    try:
        target_id = int(item["jasoseol_id"])
        target_title = item.get("job_role", "기타 직무")
        
        # 1. 중복 체크 (공고 ID + 직무명 조합 확인)
        exists = db.query(models.JobPosting).filter(
            and_(models.JobPosting.jasoseol_id == target_id, models.JobPosting.job_role == target_title)
        ).first()
        
        if exists:
            # print(f"⏭️ [Skip] 이미 존재: {target_id} - {target_title}")
            return 
        
        # 2. 데이터 가공
        start_dt = datetime.fromisoformat(item["employment_start_date"]) if item["employment_start_date"] else None
        end_dt = datetime.fromisoformat(item["employment_end_date"]) if item["employment_end_date"] else None
        c_type = map_company_type(item.get("company_type"))
        career_val = map_career_type(item.get("question_career_type", []))

        # 3. JobPosting 저장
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
            recruit_image=item["recruit_image_url"] or "",
            employment_type=item["employment_type"],
            employment_start_date=start_dt,
            employment_end_date=end_dt,
            view_count=0
        )
        db.add(new_posting)
        db.commit() 
        db.refresh(new_posting) 
        
        # 4. OCR 데이터 저장 (JSON 컬럼 사용)
        ocr_result = item.get("ocr_result")
        if ocr_result and "jobs" in ocr_result:
            matched_job_info = None
            
            # OCR 결과 리스트 중 현재 직무(target_title)와 일치하는 것 찾기
            for job in ocr_result["jobs"]:
                # 공백 제거 및 정규화 후 비교
                if normalize_text(job.get("job_role")) == normalize_text(target_title):
                    matched_job_info = job
                    break
            
            # 매칭된 정보가 있으면 저장
            if matched_job_info:
                new_ocr = models.JobPostingOCR(
                    job_posting_id=new_posting.id,
                    company_name=ocr_result.get("company") or item["company_name"],
                    job_role=matched_job_info.get("job_role"),  
                    job_info=matched_job_info.get("job_info", []) 
                )
                db.add(new_ocr)
                db.commit()

        # 5. 자소서 문항 저장
        for q in item.get("question_text", []):
            db.add(models.PostingQuestion(
                posting_id=new_posting.id,
                question_text=q["question_content"],
                max_chars=q.get("max_chars")
            ))
            
        db.commit()
        logger.info(f"💾 [저장 완료] {item['company_name']} - {target_title}")

    except Exception as e:
        db.rollback()
        logger.error(f"❌ 저장 실패 ({item.get('jasoseol_id')}): {e}")
    finally:
        db.close()

# ==============================
# [Async] 메인 크롤링 함수
# ==============================
async def run_recruit_crawl() -> str:
    BASE_URL = "https://jasoseol.com/search"
    DETAIL_BASE_URL = "https://jasoseol.com/recruit"
    # 수집할 직무 ID 목록
    # DUTY_IDS = "160,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182"
    DUTY_IDS = "164,165,167,168,172,173,174,175,176,177,178,179,180,181,182"
    HEADERS = {"User-Agent": "Mozilla/5.0"}
    
    recruit_map = {}
    page_num = 1
    
    # -------------------------------
    # 1. 리스트 페이지 수집 (httpx)
    # -------------------------------
    logger.info("▶️ 리스트 페이지 수집 시작...")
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
                    
                    company_name = card.find("h5").get_text(strip=True) if card.find("h5") else "Unknown"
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
                logger.info(f"📄 리스트 {page_num}페이지 완료 (누적 {len(recruit_map)}건)")
                page_num += 1
                await asyncio.sleep(0.3)
            except Exception as e:
                logger.error(f"⚠️ 리스트 크롤링 중 에러 (Page {page_num}): {e}")
                break

    # -------------------------------
    # 2. 상세 페이지 수집 & 즉시 저장
    # -------------------------------
    ocr_cache = {} # OCR 중복 호출 방지 캐시
    
    logger.info(f"▶️ 상세 페이지 수집 시작 (총 {len(recruit_map)}건)")
    
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=True,
            args=["--disable-dev-shm-usage", "--no-sandbox"]
        )
        context = await browser.new_context(user_agent="Mozilla/5.0")
        page = await context.new_page()
        
        async with httpx.AsyncClient(headers=HEADERS) as http_client:
            for rid, base in recruit_map.items():
                
                # [전체 스킵 체크] 
                # 해당 공고(rid)에 대해 DB에 질문 데이터가 이미 존재한다면, 
                # 크롤링이 완료된 것으로 간주하고 상세 페이지 진입 자체를 스킵
                db = SessionLocal()
                is_complete = db.query(models.JobPosting).filter(
                    models.JobPosting.jasoseol_id == int(rid)
                ).join(models.PostingQuestion, models.JobPosting.id == models.PostingQuestion.posting_id).first()
                db.close()

                if is_complete:
                    logger.info(f"⏭️ [완전 중복] ID {rid}: 스킵")
                    continue
                
                logger.info(f"➡️ 상세 처리 중: {rid} ({base['company_name']})")
                
                try:
                    # 1. 상세 페이지 이동
                    try:
                        await page.goto(base["detail_url"], wait_until="domcontentloaded", timeout=15000)
                        await page.wait_for_selector("div.html-container", timeout=5000)
                    except:
                        # 로딩 실패시 다음 공고로
                        continue

                    # 2. 자소서 문항 수집 (직무 리스트 파악용)
                    questions = await crawl_employment_questions(page)
                    
                    # 직무 리스트 추출 (OCR 프롬프트에 주입할 정보)
                    job_roles_list = list(set([q["job_role"] for q in questions if q.get("job_role")]))

                    # 3. HTML 파싱 (날짜, 이미지 URL, 채용사이트 URL)
                    res = await http_client.get(base["detail_url"], timeout=10)
                    soup = BeautifulSoup(res.text, "html.parser")
                    
                    # 채용 사이트 링크
                    career_site_url = None
                    for a_tag in soup.find_all("a", href=True):
                        btn = a_tag.find("button")
                        if btn and btn.get_text(strip=True) == "채용 사이트":
                            career_site_url = a_tag["href"]
                            break
                    
                    # 이미지 URL (JSON-LD)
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

                    # 태그 직접 찾기 방식 (보완)
                    if not recruit_image_url:
                        img_tag = soup.find("img", src=re.compile(r"content_images"))
                        if img_tag: recruit_image_url = img_tag.get("src")                 
                    
                    
                    # 마감일 및 날짜 파싱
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
                    
                    # 4. OCR 처리 (텍스트 공고 확인 -> 이미지 다운 -> 분석)
                    ocr_res = None
                    temp_image_path = ""

                    is_text_posting = await has_meaningful_text_in_html_container(page)

                    if is_text_posting:
                        logger.info(f"⏩ 텍스트 공고라 OCR 스킵: {rid}")
                        continue                                      
                    
                    else:              
                        if rid in ocr_cache:
                            logger.info(f"[OCR] 캐시 사용: {rid}")                            
                            ocr_res = ocr_cache[rid]["result"]
                        elif recruit_image_url:
                            try:
                                # 이미지 임시 다운로드
                                temp_image_path = await download_recruit_image(http_client, recruit_image_url, rid)
                                
                                if temp_image_path and os.path.exists(temp_image_path):
                                    # OCR 분석 수행
                                    ocr_res = await process_ocr_analysis(
                                        image_path=temp_image_path,
                                        company_name=base["company_name"],
                                        job_roles=job_roles_list
                                    )
                                    ocr_cache[rid] = {"result": ocr_res}
                            except Exception as e:
                                logger.error(f"❌ OCR 처리 중 에러: {e}")
                            finally:
                                # [핵심] 분석이 끝난 후 파일 삭제
                                if temp_image_path and os.path.exists(temp_image_path):
                                    os.remove(temp_image_path)
                                    logger.info(f"🗑️ 임시 이미지 삭제 완료: {temp_image_path}")


                    # 5. [저장] 직무(Question Set) 별로 데이터 구성 후 즉시 저장
                    for q_set in questions:
                        single_item = {
                            **base,
                            "jasoseol_id": rid,
                            "career_site_url": career_site_url,
                            "recruit_image_url": recruit_image_url,
                            "ocr_result": ocr_res, 
                            "employment_type": employment_type,
                            "employment_start_date": to_iso(start_date),
                            "employment_end_date": to_iso(end_date),
                            "job_role": q_set.get("job_role"),
                            "question_career_type": q_set.get("career_type"),
                            "question_text": q_set.get("question_text")
                        }
                        
                        # 건별 저장 함수 호출
                        await save_posting(single_item)
                    
                    await asyncio.sleep(0.3)
                    
                except Exception as e:
                    logger.error(f"❌ 상세 처리 중 에러 ({rid}): {e}")
                    continue
        
        await browser.close()
    
    return "Done"