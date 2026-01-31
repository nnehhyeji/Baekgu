# app/services/scoring/matcher.py
import re
from typing import List, Set
from app.services.job_fit.job_fit_utils import SKILL_SYNONYMS

def _map_text_to_skill_set(text_list: List[str]) -> Set[str]:
    if not text_list: return set()
    normalized_set = set()
    merged_text = " ".join(text_list).lower()
    merged_text = re.sub(r"[^a-z0-9가-힣]", " ", merged_text) # 정규화

    for key, aliases in SKILL_SYNONYMS.items():
        for alias in aliases:
            if alias in merged_text:
                normalized_set.add(key)
                break
    return normalized_set

def calculate_score(user_skills: List[str], user_exp: List[str], job_info: List[str]) -> dict:
    """
    빠르게 점수만 계산해서 리턴
    """
    user_set = _map_text_to_skill_set(user_skills or []) | _map_text_to_skill_set(user_exp or [])
    job_set = _map_text_to_skill_set(job_info or [])

    if len(job_set) < 2:
        return {"score": 0.0, "matched": [], "missing": list(job_set)}

    matched = user_set & job_set
    score = (len(matched) / len(job_set)) * 100
    
    return {
        "score": round(score, 2),
        "matched": list(matched),
        "missing": list(job_set - user_set)
    }