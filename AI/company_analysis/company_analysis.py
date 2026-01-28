import os
import subprocess
import sys

# ==============================
# 경로 설정
# ==============================
BASE_DIR = r"C:\Users\SSAFY\Desktop\S14P11B111\AI"

DART_TEXT_DIR = os.path.join(BASE_DIR, "DART_crawl")
OUTPUT_DIR = os.path.join(BASE_DIR, "company_analysis")

DART_SCRIPT = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\company_analysis\DART.py"
PERPLEXITY_SCRIPT = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\company_analysis\perplexity.py"

os.makedirs(OUTPUT_DIR, exist_ok=True)


# ==============================
# 메인 실행 함수
# ==============================
def run_company_analysis(company: str):
    """
    1. DART 텍스트 존재 여부 확인
    2. 있으면 DART.py 먼저 실행
       → 실패 시 Perplexity.py로 fallback
    3. 없으면 Perplexity.py 실행
    """

    dart_txt_path = os.path.join(
        DART_TEXT_DIR,
        f"{company}_DART.txt"
    )

    def run_script(script_path: str, mode: str) -> bool:
        try:
            subprocess.run(
                [
                    sys.executable,
                    script_path,
                    "--company", company
                ],
                check=True
            )
            print(f"🎉 {mode} 분석 완료: {company}.json 생성")
            return True
        except subprocess.CalledProcessError:
            print(f"❌ {mode} 분석 실패: {company}")
            return False

    # 1️⃣ DART 텍스트가 있는 경우
    if os.path.exists(dart_txt_path):
        print(f"✅ DART 공시 존재 → DART 기반 분석 시도: {company}")

        dart_success = run_script(DART_SCRIPT, "DART")

        # 2️⃣ DART 실패 시 fallback
        if not dart_success:
            print(f"🔁 DART 실패 → Perplexity 기반 분석으로 fallback: {company}")
            run_script(PERPLEXITY_SCRIPT, "PERPLEXITY")

    # 3️⃣ DART 텍스트가 없는 경우
    else:
        print(f"⚠️ DART 공시 없음 → Perplexity 기반 분석 실행: {company}")
        run_script(PERPLEXITY_SCRIPT, "PERPLEXITY")



# ==============================
# 실행
# ==============================
if __name__ == "__main__":
    company = "AIA생명"  # ← 여기만 바꾸면 됨
    run_company_analysis(company)
