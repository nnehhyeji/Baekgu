# import os

# # 언어와 프레임 워크를 판단하는 함수
# def detect_language_and_framework(repo_root: str):
#     java, python, js = 0, 0, 0

#     for root, _, files in os.walk(repo_root):
#         for f in files:
#             if f.endswith(".java"):
#                 java += 1
#             elif f.endswith(".py"):
#                 python += 1
#             elif f.endswith((".js", ".ts", ".tsx")):
#                 js += 1

#     if java >= python and java >= js:
#         return "backend", "spring", "Java"
#     elif python >= java:
#         return "backend", "fastapi", "Python"
#     else:
#         return "frontend", None, "JavaScript"