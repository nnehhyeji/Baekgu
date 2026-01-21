def clean_text(s: str) -> str:
    return " ".join(s.split())

def dedup_list(items):
    if not items:
        return []

    seen = set()
    result = []

    for item in items:
        if not item:
            continue

        cleaned = clean_text(item)
        key = cleaned.lower()
        
        if key not in seen:
            seen.add(key)
            result.append(cleaned)
    return result


def normalize_job_posting(data: dict) -> dict:
    job_groups = data.get("job_groups", [])

    normalized_groups = []

    for group in job_groups:
        group["main_tasks"] = dedup_list(group.get("main_tasks", []))
        group["required_skills"] = dedup_list(group.get("required_skills", []))
        group["qualifications"] = dedup_list(group.get("qualifications", []))
        group["preferred"] = dedup_list(group.get("preferred", []))

        if group.get("job_title"):  # ✅ 직무명 없는 row 제거
            normalized_groups.append(group)
    data["job_groups"] = normalized_groups
    return data
