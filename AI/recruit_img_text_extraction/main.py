import os
import json
from ocr.vision_ocr import extract_job_posting

if not os.getenv("GMS_API_KEY"):
    raise RuntimeError("GMS_API_KEY 환경 변수가 설정되어 있지 않습니다.")

company = '현대리바트'
def main():
    image_path = rf"C:\Users\SSAFY\Desktop\S14P11B111\AI\job_employee_crawl\recruit_img\{company}.png"

    result = extract_job_posting(image_path)
    result.company_name = company

    # 결과 확인
    print("✅ OCR 결과")
   

    # 📄 JSON 파일로 저장
    output_path = rf"C:\Users\SSAFY\Desktop\S14P11B111\AI\recruit_img_text_extraction\output\{company}.json"
    os.makedirs(os.path.dirname(output_path), exist_ok=True)  # 폴더 없으면 생성
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(result.model_dump(), f, indent=2, ensure_ascii=False)

    print(f"✅ OCR 결과가 {output_path}에 저장되었습니다.")

if __name__ == "__main__":
    main()