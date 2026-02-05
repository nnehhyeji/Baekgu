import json
from openai import AsyncOpenAI
from loguru import logger
import os

# 비동기 클라이언트 사용
client = AsyncOpenAI(
    api_key=os.getenv("GMS_API_KEY"),
    base_url=os.getenv("GMS_GPT_BASE_URL")
)

def _safe_json_load(text: str) -> dict:
    text = text.strip()
    if text.startswith("```"):
        lines = text.splitlines()
        # 첫 줄(```json)과 끝 줄(```) 제거 시도
        if lines[0].startswith("```"): lines = lines[1:]
        if lines and lines[-1].strip() == "```": lines = lines[:-1]
        text = "\n".join(lines).strip()
    return json.loads(text)

async def structure_portfolio_data(ocr_data: dict) -> dict:
    """
    OCR 결과(Dict)를 받아 LLM을 통해 구조화된 JSON 반환 (비동기)
    """
    # 1. OCR 텍스트를 하나의 문자열로 합치기
    ocr_blocks = []
    
    # ✅ [수정] 페이지 번호 기준 자연수 정렬 (중요!)
    def get_page_num(filename):
        try:
            # page_1_uuid.png -> 1 추출
            return int(filename.split('_')[1])
        except (IndexError, ValueError):
            return float('inf') # 형식이 다르면 맨 뒤로

    sorted_keys = sorted(ocr_data.keys(), key=get_page_num)
    logger.debug(f"📄 정렬된 페이지 순서: {sorted_keys}") # 디버깅용 로그

    for filename in sorted_keys:
        text_list = ocr_data[filename]
        # 리스트가 비어있을 경우 대비
        if not text_list: 
            continue
        joined_text = " ".join(text_list)
        ocr_blocks.append(f"[{filename}]\n{joined_text}")

    full_text = "\n\n".join(ocr_blocks)

    # 2. 프롬프트 구성
    prompt = f"""
    너는 **개발자 포트폴리오 구조화 AI**다.
    아래 텍스트는 PDF 포트폴리오를 OCR로 추출한 결과이며, 단어 단위로 분절되어 있고 노이즈가 섞여 있다.
    이 OCR 결과를 바탕으로, 포트폴리오를 **채용 관점에서 의미 있는 구조화된 JSON 데이터**로 재구성하라.

    [규칙]
    - 반드시 JSON 형식만 출력.
    - 개인정보(이름, 연락처) 제거.
    - OCR 노이즈(기호, 단독 숫자, 깨진 단어)는 제거
    - 명확히 드러난 정보만 사용하고 추측하지 말 것
    - 기술명은 원문 표기를 최대한 유지
    - name이나 contact와 같은 개인정보는 제거

    [OCR 원문]
    {full_text}
    """

    # 3. LLM 호출
    try:
        response = await client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "You are a JSON extractor."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.1
        )
        result_text = response.choices[0].message.content.strip()
        return _safe_json_load(result_text)
        
    except Exception as e:
        logger.error(f"❌ 구조화 실패: {e}")
        return {"error": str(e), "raw_text": full_text[:500]}