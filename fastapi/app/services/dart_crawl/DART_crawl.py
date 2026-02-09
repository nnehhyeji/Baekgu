import os
import re
import asyncio
import OpenDartReader
from bs4 import BeautifulSoup
from dotenv import load_dotenv
from loguru import logger

# 1. 환경 변수 로드 강제 실행
load_dotenv()

# 전역 변수 선언 (처음엔 None)
client = None

# ==============================
# 1. DART 설정
# ==============================
def get_dart_client():
    """DART 클라이언트를 싱글톤처럼 반환"""
    global client
    if client is None:
        api_key = os.getenv("DART_API_KEY")
        if not api_key:
            logger.warning("⚠️ [DART] DART_API_KEY를 찾을 수 없습니다. .env 파일을 확인하세요.")
            return None
        client = OpenDartReader(api_key)
    return client



# ==============================
# 2. [동기] 실제 크롤링 로직
# ==============================
def _crawl_dart_sync(company: str) -> dict | None:
    """
    OpenDartReader는 동기 라이브러리이므로 
    이 함수는 일반 동기 함수(def)로 유지합니다.
    """
    client = get_dart_client()
    if not client:
        return None

    try:
        # 1️⃣ 보고서 목록 조회
        reports = client.list(company)

        if reports is None or reports.empty:
            logger.warning(f"❌ 보고서 없음: {company}")
            return None

        # 분기 / 반기보고서만 필터링
        quarter_reports = reports[
            reports["report_nm"].str.contains("분기보고서|반기보고서", na=False)
        ]

        if quarter_reports.empty:
            logger.warning(f"❌ 분기/반기보고서 없음: {company}")
            return None

        # 2️⃣ 최신 보고서 선택
        latest = quarter_reports.iloc[0]
        rcept_no = latest["rcept_no"]

        # 3️⃣ 보고서 원문(XML) 조회 (네트워크 대기 발생 구간)
        xml = client.document(rcept_no)
        soup = BeautifulSoup(xml, "lxml-xml")
        full_text = soup.get_text("\n", strip=True)

        # 4️⃣ 'II. 사업의 내용' 추출
        section_pattern = re.compile(
            r"II\.\s*사업의 내용(.+?)(?=III\.|\Z)",
            re.DOTALL
        )

        match = section_pattern.search(full_text)

        if not match:
            logger.warning(f"⚠️ 사업의 내용 섹션 없음: {company}")
            return None

        business_section = match.group(0).strip()

        # 5️⃣ JSON 반환
        return {
            "company": company,
            "business_section": business_section
        }

    except Exception as e:
        logger.error(f"❌ DART 크롤링 실패: {company} / {e}")
        return None

# ==============================
# 3. [비동기] 래퍼 함수 (외부 호출용)
# ==============================
async def crawl_dart_business_section(company: str) -> dict | None:
    """
    동기 함수인 _crawl_dart_sync를 별도 스레드에서 실행하여
    비동기 이벤트 루프가 차단되지 않도록 합니다.
    """
    loop = asyncio.get_event_loop()
    # run_in_executor를 통해 동기 함수를 스레드풀로 보냄
    result = await loop.run_in_executor(None, _crawl_dart_sync, company)
    return result