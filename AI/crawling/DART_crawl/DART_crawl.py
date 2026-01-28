import os
import re
import time
from bs4 import BeautifulSoup
import OpenDartReader

# ==============================
# 1. DART 설정
# ==============================
API_KEY = "5ddf5d0ecda283666603b615b64362aef1e16aee"
dart = OpenDartReader(API_KEY)

# ==============================
# 2. DART 크롤링 함수
# ==============================
def crawl_dart_business_section(
    company: str,
    output_dir: str
) -> str | None:
    """
    회사명을 입력받아
    - 분기/반기보고서 조회
    - 최신 보고서의 'II. 사업의 내용' 섹션 추출
    - 텍스트 파일로 저장

    return:
    - 저장된 파일 경로 (성공)
    - None (보고서 없음 또는 실패)
    """

    print(f"📄 DART 크롤링 시작: {company}")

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

        # ==============================
        # 5️⃣ 저장
        # ==============================
        os.makedirs(output_dir, exist_ok=True)
        output_path = os.path.join(output_dir, f"{company}_DART.txt")

        with open(output_path, "w", encoding="utf-8") as f:
            f.write(business_section)

        print(f"✅ 저장 완료: {output_path}")
        return output_path

    except Exception as e:
        print(f"❌ 실패: {company} / {e}")
        return None


# ==============================
# 3. 실행 예시
# ==============================
if __name__ == "__main__":
    company = "현대케피코" # 여기 회사 변수명 바꿔가면서 실행 !
    OUTPUT_DIR = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\DART_crawl"

    crawl_dart_business_section(
        company=company,
        output_dir=OUTPUT_DIR
    )

    # DART rate limit 대비
    time.sleep(1.0)
