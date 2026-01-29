from single_analysis_method import detect_vue_language ,detect_react_language,collect_ai_files, collect_frontend_vue_files, collect_frontend_react_files, collect_spring_backend_files, collect_fastapi_django_backend_files,summarize_file_with_llm, split_into_batches,summarize_batch_semantic, analyze_project_from_batches, analyze_commit_style
import os
import json
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

client = OpenAI(
    api_key=os.getenv("GMS_API_KEY"),
    base_url=os.getenv("GMS_GPT_BASE_URL")
)


OWNER = 'mkj0331'
REPO = 'New_Song_Recommend_PJT'

user_input = "나는 해당 프로젝트에서 AI를 맡아서, 데이터 파이프라인 전반을 맡았어."

repo_root = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\crawling\github_crawl(repo+commit)\output\New_Song_Recommend_PJT"

position = 'ai' # backend / frontend

if (position == 'backend'):
    framework = 'spring' # spring / fastapi / django
    if (framework == 'spring'): 
        language = "Java"    
        selected_files = collect_spring_backend_files(repo_root=repo_root)
    elif (framework == 'fastapi') or (framework == 'django'):
        language='Python'
        selected_files = collect_fastapi_django_backend_files(repo_root=repo_root)
elif position == 'frontend':
    framework = 'vue' # react / vue
    if framework == 'react':
        language = detect_react_language(repo_root=repo_root)
        selected_files = collect_frontend_react_files(repo_root=repo_root)
    elif framework == 'vue':
        language = detect_vue_language(repo_root=repo_root)
        selected_files = collect_frontend_vue_files(repo_root=repo_root)
elif position == 'ai':
    language = 'Python'
    selected_files = collect_ai_files(repo_root=repo_root)



print("선별된 파일 개수:", len(selected_files))

# import random

# selected_files = random.sample(selected_files, 12)

#####################################################
### 개별 파일 분석 및 요약

selected_file_summaries = []

for i, file in enumerate(selected_files):
    result = summarize_file_with_llm(
            path=file["path"],
            content=file["content"],
            client=client,
            user_input = user_input)

    selected_file_summaries.append(result)

    INDIVIDUAL_DIR = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\single_analysis\individual_summaries"
    os.makedirs(INDIVIDUAL_DIR, exist_ok=True)
    
    output_path = os.path.join(INDIVIDUAL_DIR, f"{REPO}_files_{i}.json")
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
        print(f"선별된 파일 저장 완료: {output_path}")

        
###############################
### 배치로 나누기
batches = split_into_batches(
    items=selected_file_summaries,
    batch_size=10
)
print("배치(10)으로 나누기 완료")


##########################################################

# 5. 배치 단위로 의미 요약(LLM 1회 x batch 수)
batch_semantic_summaries = []
BATCH_SUMMARY_DIR = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\single_analysis\batch_summaries"
os.makedirs(BATCH_SUMMARY_DIR, exist_ok=True)

total = len(batches)

for idx, batch in enumerate(batches, 1):
    print(f"[BATCH {idx}/{total}] START")

    batch_json = {
        "batch_id": idx,
        "files_count": len(batch),
        "summaries": batch
    }

    try:
        semantic = summarize_batch_semantic(
            batch_data=batch_json,
            client=client
        )

        batch_semantic_summaries.append(semantic)

        output_path = os.path.join(
            BATCH_SUMMARY_DIR,
            f"batch_{idx}_semantic.json"
        )

        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(semantic, f, ensure_ascii=False, indent=2)

        print(f"[BATCH {idx}/{total}] DONE")

    except Exception as e:
        print(f"[BATCH {idx}/{total}] ERROR :: {e}")

print("배치 별 요약 완료")


# ==============================
# 6. 요약된 파일들 바탕으로 최종 리포트 생성
# ==============================
final_result = analyze_project_from_batches(
    batch_semantic_summaries=batch_semantic_summaries,
    client=client,
    repo_analysis_id=f"{OWNER}_{REPO}"
)

final_result['language'] = language # 언어 우선 Java 기반으로 분석



# ==============================
# 7. 커밋 스타일 분석해서 협업 지표 리포트에 추가
# =============================

with open(
    rf"C:\Users\SSAFY\Desktop\S14P11B111\AI\crawling\github_crawl(repo+commit)\output\New_Song_Recommend_PJT\mkj0331_New_Song_Recommend_PJT_commit_metadata.json",
    encoding="utf-8"
) as f:
    commit_metadata = json.load(f)

commit_style = analyze_commit_style(
    commit_metadata=commit_metadata,
    client=client
)
final_result["collaboration_style"] = commit_style


# ==============================
# 9. 분석 리포트 저장
# ==============================
BASE_OUTPUT_DIR = r"C:\Users\SSAFY\Desktop\S14P11B111\AI\single_analysis"

final_output_path = os.path.join(
    BASE_OUTPUT_DIR, f"{OWNER}_{REPO}_single_analysis.json"
)

with open(final_output_path, "w", encoding="utf-8") as f:
    json.dump(final_result, f, ensure_ascii=False, indent=2)

print("프로젝트 최종 분석 완료")