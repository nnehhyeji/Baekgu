import re
from typing import List, Set, Dict, Any
from app.services.job_fit.job_fit_utils import SKILL_SYNONYMS

# =====================================================
# [설정] 핵심 직무 키워드 (데이터가 적어도 점수를 줄 예외 목록)
# =====================================================
CORE_ROLE_SKILLS = {"backend", "frontend", "ai", "data"}

# =====================================================
# [내부 함수] 텍스트 정규화 (업그레이드 됨)
# =====================================================
def _normalize_text(text: str) -> str:
    """
    대소문자 통일, 특수문자 제거, 공백 정규화를 수행
    """
    text = text.lower()
    text = re.sub(r"[^a-z0-9가-힣]", " ", text) # 한글/영어/숫자 제외 제거
    text = re.sub(r"\s+", " ", text).strip()   # 중복 공백 제거
    return text

def _map_text_to_skill_set(text_list: List[str]) -> Set[str]:
    """
    리스트를 받아 스킬 Set으로 변환 (매칭 정확도 개선됨)
    """
    if not text_list: return set()
    
    normalized_set = set()
    # 입력 텍스트 전체를 하나의 문자열로 합치고 정규화
    merged_text = _normalize_text(" ".join(text_list))

    for key, aliases in SKILL_SYNONYMS.items():
        for alias in aliases:
            # [핵심 개선] 비교할 사전(alias)도 똑같이 정규화해서 비교
            # 예: 사전의 "Node.js" -> "nodejs"로 변환되어 정확히 매칭됨
            alias_norm = _normalize_text(alias)
            
            if alias_norm and alias_norm in merged_text:
                normalized_set.add(key)
                break
                
    return normalized_set

# =====================================================
# [메인 함수] 기존과 인풋/아웃풋 100% 동일
# =====================================================
def calculate_score(user_skills: List[str], user_exp: List[str], job_info: List[str]) -> dict:
    """
    Input:
      - user_skills: 유저 스택 리스트
      - user_exp: 유저 경험 리스트
      - job_info: 공고 텍스트 리스트
    Output:
      - Dictionary {"score": float, "matched": list, "missing": list}
    """
    
    # 1. 유저 스킬 + 경험 합치기
    user_set = _map_text_to_skill_set(user_skills or []) | _map_text_to_skill_set(user_exp or [])
    
    # 2. 공고 스킬 추출
    job_set = _map_text_to_skill_set(job_info or [])

    # 3. 예외 처리 (데이터가 너무 적을 때)
    # 개선점: 스킬이 1개라도 'backend' 같은 핵심 단어면 점수 계산 시도
    if len(job_set) < 2:
        if not (job_set & CORE_ROLE_SKILLS):
            return {"score": 0.0, "matched": [], "missing": list(job_set)}

    # 4. 점수 계산
    matched = user_set & job_set
    missing = job_set - user_set
    
    if len(job_set) == 0:
        score = 0.0
    else:
        score = (len(matched) / len(job_set)) * 100
    
    # 5. 기존 포맷 그대로 리턴
    return {
        "score": round(score, 2),
        "matched": list(matched),
        "missing": list(missing)
    }