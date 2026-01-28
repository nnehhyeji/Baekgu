import os
import re
import time
import OpenDartReader
from bs4 import BeautifulSoup
from dotenv import load_dotenv

# ==============================
# 1. DART 설정
# ==============================
load_dotenv()
API_KEY = os.getenv("DART_API_KEY")
dart = OpenDartReader(API_KEY)

# ==============================
# 2. DART 크롤링 함수
# ==============================
def crawl_dart_business_section(company: str) -> dict | None:
    """
    회사명을 입력받아
    - 분기/반기보고서 조회
    - 최신 보고서의 'II. 사업의 내용' 섹션 추출
    - 텍스트 파일로 저장

    return:
    - 저장된 파일 경로 (성공)
    - None (보고서 없음 또는 실패)
    """
    try:
        # ==============================
        # 1️⃣ 보고서 목록 조회
        # ==============================
        reports = dart.list(company)

        if reports is None or reports.empty:
            print(f"❌ 보고서 없음: {company}")
            return None

        # 분기 / 반기보고서만 필터링
        quarter_reports = reports[
            reports["report_nm"].str.contains("분기보고서|반기보고서", na=False)
        ]

        if quarter_reports.empty:
            print(f"❌ 분기/반기보고서 없음: {company}")
            return None

        # ==============================
        # 2️⃣ 최신 보고서 선택
        # ==============================
        latest = quarter_reports.iloc[0]
        rcept_no = latest["rcept_no"]

        # ==============================
        # 3️⃣ 보고서 원문(XML) 조회
        # ==============================
        xml = dart.document(rcept_no)
        soup = BeautifulSoup(xml, "lxml-xml")
        full_text = soup.get_text("\n", strip=True)

        # ==============================
        # 4️⃣ 'II. 사업의 내용' 추출
        # ==============================
        section_pattern = re.compile(
            r"II\.\s*사업의 내용(.+?)(?=III\.|\Z)",
            re.DOTALL
        )

        match = section_pattern.search(full_text)

        if not match:
            print(f"⚠️ 사업의 내용 섹션 없음: {company}")
            return None

        business_section = match.group(0).strip()

        # 5️⃣ JSON으로 바로 반환
        # ==============================
        return {
            "company": company,
            "business_section": business_section
        }

    except Exception as e:
        print(f"❌ 실패: {company} / {e}")
        return None