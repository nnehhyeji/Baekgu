from playwright.sync_api import sync_playwright
import json
import time

all_data = []

with sync_playwright() as p:
    browser = p.chromium.launch(headless=False)  # headless=False로 브라우저 열기
    page = browser.new_page()
    
    # 여기에 대상 URL 넣기
    page.goto("https://jasoseol.com/recruit/102162")
    
    # li 중 자소서 문항 보기 버튼이 있는 것만 선택
    items = page.locator("li:has(button:text('자소서 문항 보기'))")
    count = items.count()
    print("버튼 수:", count)
    
    for i in range(count):
        item = items.nth(i)
        
        # 직군 / 직무 안전하게 가져오기
        try:
            spans = item.locator("span")
            divs = item.locator("div")
            job_title_raw = spans.nth(0).inner_text()  # 기존 직군 문자열
            job_title = job_title_raw.split("/")       # '/' 기준으로 나눠서 리스트로 변환
            job_role_raw = divs.nth(1).inner_text()   # 직무 + 작성자 수 등
            # \n 기준으로 두 번째 줄(직무명)만 추출
            job_role = job_role_raw.split("\n")[1] if "\n" in job_role_raw else job_role_raw
            
        except Exception as e:
            print(f"{i+1}번째 버튼: 직군/직무 못가져옴 | 오류:", e)
            job_title, job_role = "", ""
        
        button = item.locator("button:text('자소서 문항 보기')")
        if button.count() == 0:
            print(f"{i+1}번째 버튼: 버튼 없음, 건너뜀")
            continue
        
        # hover 후 JSON 요청 받기
        try:
            with page.expect_response("**/employment/employment_question.json") as response_info:
                button.hover()
            res_full = response_info.value.json()
            
            # employment_question 키만 추출해서 바로 올리기
            if "employment_question" in res_full:
                employment_question = [
                    {
                        "question": q.get("question"),
                        "number": q.get("number"),
                        "total_count": q.get("total_count")
                    }
                    for q in res_full["employment_question"]
                ]
            else:
                employment_question = []
        except Exception as e:
            print(f"{i+1}번째 버튼: JSON 요청 없음 | 오류:", e)
            employment_question = []

        all_data.append({
            "career_type": job_title,
            "job_role": job_role,
            "employment_question": employment_question
        })
        print(f"{i+1}번째 버튼 JSON 수집 완료")
        time.sleep(0.2)  # 너무 빠른 hover 방지

    # 수집한 데이터를 JSON 파일로 저장
    with open("questions.json", "w", encoding="utf-8") as f:
        json.dump(all_data, f, ensure_ascii=False, indent=4)
    
    print("모든 버튼 수집 완료!")

    browser.close()
