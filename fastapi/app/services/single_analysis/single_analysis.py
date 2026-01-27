# import os
# import json
# from dotenv import load_dotenv
# from openai import OpenAI

# from app.services.single_analysis.detect import detect_language_and_framework
# from app.services.single_analysis.single_analysis_method import (
#     collect_spring_backend_files,
#     collect_fastapi_django_backend_files,
#     collect_frontend_files,
#     summarize_file_with_llm,
#     split_into_batches,
#     summarize_batch_semantic,
#     analyze_project_from_batches,
#     analyze_commit_style,
# )

# # ==========================
# # 환경 변수 로딩
# # ==========================
# load_dotenv()

# BASE_REPO_DIR = os.getenv("GITHUB_REPO_BASE_DIR")
# BASE_OUTPUT_DIR = os.getenv("ANALYSIS_OUTPUT_DIR")

# # ==========================
# # OpenAI Client
# # ==========================
# client = OpenAI(
#     api_key=os.getenv("GMS_API_KEY"),
#     base_url=os.getenv("GMS_GPT_BASE_URL")
# )

# # ==========================
# # Service Entry Point
# # ==========================
# def run_github_single_analysis(
#     owner, repo, userinput
# ) -> str:
#     """
#     GitHub 단일 레포 분석 서비스
#     - FastAPI / Scheduler / BackgroundTask 공용
#     """
#     # repo_root = os.path.join(BASE_REPO_DIR, repo)
#     repo_root = os.path.join(BASE_REPO_DIR, owner, repo)

#     if not os.path.isdir(repo_root):
#         raise FileNotFoundError(f"레포 경로가 존재하지 않습니다: {repo_root}")

#     # 0️⃣ 언어 / 포지션 감지
#     position, framework, language = detect_language_and_framework(repo_root)

#     # 1️⃣ 파일 수집
#     if position == "backend":
#         if framework == "spring":
#             selected_files = collect_spring_backend_files(repo_root)
#         else:
#             selected_files = collect_fastapi_django_backend_files(repo_root)
#     else:
#         selected_files = collect_frontend_files(repo_root)

#     if not selected_files:
#         raise ValueError("분석할 파일이 없습니다.")

#     # 2️⃣ 개별 파일 요약
#     summaries = []
#     for f in selected_files:
#         summaries.append(
#             summarize_file_with_llm(
#                 path=f["path"],
#                 content=f["content"],
#                 client=client,
#                 user_input=userinput
#             )
#         )

#     # 3️⃣ 배치 요약
#     batches = split_into_batches(summaries, batch_size=10)
#     batch_semantic_summaries = []

#     for idx, batch in enumerate(batches, start=1):
#         semantic = summarize_batch_semantic(
#             {
#                 "batch_id": idx,
#                 "files_count": len(batch),
#                 "summaries": batch
#             },
#             client
#         )
#         batch_semantic_summaries.append(semantic)

#     # 4️⃣ 최종 분석
#     final_result = analyze_project_from_batches(
#         batch_semantic_summaries=batch_semantic_summaries,
#         client=client,
#         repo_analysis_id=f"{owner}_{repo}"
#     )

#     final_result.update({
#         "language": language,
#         "position": position,
#         "framework": framework
#     })

#     # 5️⃣ 커밋 스타일 분석 (옵션)
#     commit_path = os.path.join(
#         repo_root,
#         f"{owner}_{repo}_commit_metadata.json"
#     )

#     if os.path.exists(commit_path):
#         with open(commit_path, encoding="utf-8") as f:
#             commit_metadata = json.load(f)

#         final_result["collaboration_style"] = analyze_commit_style(
#             commit_metadata=commit_metadata,
#             client=client
#         )

#     # 6️⃣ 결과 저장
#     os.makedirs(BASE_OUTPUT_DIR, exist_ok=True)

#     output_path = os.path.join(
#         BASE_OUTPUT_DIR,
#         f"{owner}_{repo}_analysis.json"
#     )

#     with open(output_path, "w", encoding="utf-8") as f:
#         json.dump(final_result, f, ensure_ascii=False, indent=2)

#     return output_path