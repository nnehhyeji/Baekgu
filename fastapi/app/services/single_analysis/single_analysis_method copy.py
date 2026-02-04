import os
import json
import re
from pathlib import Path
from typing import List, Dict
from openai import AsyncOpenAI
import asyncio

client = AsyncOpenAI(
    api_key=os.getenv("GMS_API_KEY"),
    base_url=os.getenv("GMS_GPT_BASE_URL")
)


### 개별 파일 내 코드가 너무 길 때, 처음 800자와 끝 800자만 input으로 넣어서 분석 및 요약
def make_snippet_for_llm(text: str, head_len=800, tail_len=800) -> str:
    if len(text) <= head_len + tail_len:
        return text
    return (
        text[:head_len]
        + "\n\n# --- truncated ---\n\n"
        + text[-tail_len:]
    )
########################################################################################


### json 로드 시 불필요한 노이즈 제거
def safe_json_loads(text: str) -> dict:
    # 1. 마크다운 코드 블록 제거
    cleaned = re.sub(r"```(?:json)?", "", text).strip()
    
    # 2. JSON 객체 시작{ 과 끝} 찾기
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start == -1 or end == -1:
        raise ValueError("JSON 파싱 실패: 중괄호를 찾을 수 없습니다.")
    
    json_str = cleaned[start:end+1]
    
    try:
        # 정상적인 경우 바로 로드
        return json.loads(json_str)
    except json.JSONDecodeError:
        # 3. 실패 시: 제어 문자(줄바꿈, 탭 등) 처리 및 이스케이프 보정 시도
        try:
            # 문자열 내부의 실제 줄바꿈을 \n 문자열로 치환
            # (JSON 값 안에서 실제 엔터가 쳐져 있으면 파싱 에러가 납니다)
            json_str_fixed = json_str.replace('\n', '\\n').replace('\r', '\\r')
            
            # 불필요한 제어 문자 제거 (ASCII 0~31번)
            json_str_fixed = re.sub(r"[\x00-\x1F\x7F]", "", json_str_fixed)
            
            return json.loads(json_str_fixed)
        except Exception as second_err:
            print(f"DEBUG: 파싱 실패한 원문 일부 -> {json_str[:100]}...")
            raise ValueError(f"JSON 최종 파싱 실패: {str(second_err)}")
########################################################################################

# 프론트엔드 프레임워크 판별 함수
def detect_react_language(repo_root: Path) -> str:
    repo_root = Path(repo_root) 
    for path in repo_root.rglob("*"):
        if path.suffix in {".ts", ".tsx"}:
            return "TypeScript"
    return "JavaScript"

def detect_vue_language(repo_root: Path) -> str:
    repo_root = Path(repo_root) 
    for path in repo_root.rglob("*"):
        if path.suffix == ".ts":
            return "TypeScript"
    return "JavaScript"


### spring 핵심 디렉토리 + application.yml 선별 코드
from pathlib import Path
from typing import List, Dict

def collect_spring_backend_files(
    repo_root: str,
    min_service_lines: int = 40
) -> List[Dict[str, str]]:
    """
    Spring / Spring Boot 백엔드 레포에서 의미 있는 핵심 파일만 선별

    포함 기준:
    - README.md (1개, 위치 무관)
    - application.yml (1개)
    - controller 하위 .java 파일 (전부)
    - service 하위 .java 파일
        - SERVICE_KEYWORDS 포함
        - 최소 라인 수 충족
    - repository 하위 .java 파일
        - REPOSITORY_KEYWORDS 포함

    return: selected_files
    """

    repo_root = Path(repo_root)

    TARGET_DIRS = {"controller", "service", "repository"}
    SERVICE_KEYWORDS = ["@Transactional","if (", "for (", "while (","try {", "catch (","throw new","validate", "check","Event", "publish"]
    REPOSITORY_KEYWORDS = ["@Query","nativeQuery", "join","fetch","existsBy","findBy","countBy"]

    selected_files: List[Dict[str, str]] = []
    application_yml_added = False
    readme_added = False

    for path in repo_root.rglob("*"):
        if not path.is_file():
            continue

        filename_lower = path.name.lower()
        relative_path = str(path.relative_to(repo_root)).replace("\\", "/")

        # =============================
        # 0️⃣ README.md (1개만 유지)
        # =============================
        if filename_lower == "readme.md" and not readme_added:
            selected_files.append({
                "path": relative_path,
                "content": path.read_text(encoding="utf-8", errors="ignore")
            })
            readme_added = True
            continue

        # =============================
        # 1️⃣ application.yml (1개만 유지)
        # =============================
        if path.name == "application.yml" and not application_yml_added:
            selected_files.append({
                "path": relative_path,
                "content": path.read_text(encoding="utf-8", errors="ignore")
            })
            application_yml_added = True
            continue

        # =============================
        # 2️⃣ .java 파일만 이후 로직 대상
        # =============================
        if path.suffix != ".java":
            continue

        # 핵심 디렉토리 하위가 아니면 제외
        if not any(part in TARGET_DIRS for part in path.relative_to(repo_root).parts):
            continue

        content = path.read_text(encoding="utf-8", errors="ignore")

        # =============================
        # 3️⃣ Controller → 전부 유지
        # =============================
        if "/controller/" in relative_path:
            selected_files.append({
                "path": relative_path,
                "content": content
            })
            continue

        # =============================
        # 4️⃣ Service → 키워드 + 라인 수
        # =============================
        if "/service/" in relative_path:
            if (
                any(keyword in content for keyword in SERVICE_KEYWORDS)
                and content.count("\n") >= min_service_lines
            ):
                selected_files.append({
                    "path": relative_path,
                    "content": content
                })
            continue

        # =============================
        # 5️⃣ Repository → 커스텀 쿼리 여부
        # =============================
        if "/repository/" in relative_path:
            if any(keyword in content for keyword in REPOSITORY_KEYWORDS):
                selected_files.append({
                    "path": relative_path,
                    "content": content
                })
            continue

    return selected_files

#################################################################

### fastapi / django 파일 선별
def collect_fastapi_django_backend_files(repo_root: str):
    repo_root = Path(repo_root) 

    selected_files = []   
    ALLOWED_EXTENSIONS = {".py", ".md", ".yml", ".yaml"}
    EXCLUDE_DIRS = {
        "__pycache__", ".venv", "venv", ".git",
        "tests", "test", "migrations"
    }
    EXCLUDE_FILES = {
        "__init__.py",
        "manage.py",
        "settings.py",
        "asgi.py",
        "wsgi.py",
        "urls.py"  # urls.py is often boilerplate but can be included if desired.
    }
    # Removed urls.py from exclude if we want it, but I'll keep it for now as per original.
    # Wait, original didn't have urls.py in EXCLUDE_FILES. I should stick to it.
    EXCLUDE_FILES = {
        "__init__.py", "manage.py", "settings.py", "asgi.py", "wsgi.py"
    }

    for path in repo_root.rglob("*"):
        if not path.is_file():
            continue

        if path.suffix not in ALLOWED_EXTENSIONS:
            continue
            
        relative_path = path.relative_to(repo_root)
        if any(part in EXCLUDE_DIRS for part in relative_path.parts):
            continue

        if path.name in EXCLUDE_FILES:
            continue

        selected_files.append({
            "path": str(relative_path).replace("\\", "/"),
            "content": path.read_text(encoding="utf-8", errors="ignore")
        })

    return selected_files
###########################################################################


### frontend 파일 선별

def collect_frontend_react_files(repo_root: str) -> List[Dict[str, str]]:
    """React / Next.js '핵심 로직' 파일 선별 (개선됨)"""
    repo_root = Path(repo_root)
    selected_files: List[Dict[str, str]] = []
    
    # 확장자 확장
    ALLOWED_EXTENSIONS = {".tsx", ".jsx", ".ts", ".js"}
    
    # 핵심 디렉토리 확장 (src, components 포함)
    INCLUDE_DIRS = {"src", "pages", "app", "hooks", "features", "services", "apis", "store", "stores", "contexts", "components"}
    
    # 제외 디렉토리 (노이즈 제거)
    EXCLUDE_DIRS = {"node_modules", ".git", "dist", "build", "out", ".next", ".vercel", ".turbo", "assets", "public", "static", "__tests__", "tests", ".storybook", "stories"}
    
    # 제외 파일 (설정 및 엔트리)
    EXCLUDE_FILES = {"main.tsx", "index.tsx", "page.tsx", "layout.tsx", "error.tsx", "loading.tsx", "not-found.tsx", "App.tsx", "Header.tsx", "Footer.tsx", "Navbar.tsx", "Sidebar.tsx", "Layout.tsx", "next.config.js", "next.config.ts", "vite.config.ts", "vite.config.js", "tailwind.config.js", "postcss.config.js"}
    
    # 로직 판단 키워드 (조금 더 유연하게)
    LOGIC_KEYWORDS = ["useEffect", "useState", "useReducer", "useQuery", "useMutation", "fetch(", "axios", "if (", "for (", "while (", "try {", "catch (", "async ", "await ", "dispatch(", "createContext", "export const", "function"]

    for path in repo_root.rglob("*"):
        if not path.is_file(): continue
        if path.suffix not in ALLOWED_EXTENSIONS: continue
        if path.name in EXCLUDE_FILES: continue
        
        relative_path = path.relative_to(repo_root)
        if any(part in EXCLUDE_DIRS for part in relative_path.parts): continue
        
        # 만약 INCLUDE_DIRS에 명시된 폴더가 하나라도 경로에 포함되거나, 루트에 있는 파일인 경우
        in_include_dir = any(part in INCLUDE_DIRS for part in relative_path.parts)
        is_root_file = len(relative_path.parts) == 1
        
        if not (in_include_dir or is_root_file): continue

        content = path.read_text(encoding="utf-8", errors="ignore")
        # 키워드 체크 (너무 엄격하지 않게 하되 노이즈는 걸러냄)
        if not any(keyword in content for keyword in LOGIC_KEYWORDS): continue

        selected_files.append({
            "path": str(relative_path).replace("\\", "/"),
            "content": content
        })
    return selected_files

def collect_frontend_vue_files(repo_root: str) -> List[Dict[str, str]]:
    """Vue 프론트엔드 핵심 파일 선별 (개선됨)"""
    repo_root = Path(repo_root)
    selected_files: List[Dict[str, str]] = []
    ALLOWED_EXTENSIONS = {".vue", ".ts", ".js"}
    INCLUDE_DIRS = {"src", "components", "views", "pages", "composables", "store", "stores", "services", "apis", "utils"}
    EXCLUDE_DIRS = {"node_modules", ".git", "dist", "build", "public", "assets", "static", "styles", "__tests__", "tests", ".storybook", "stories"}
    EXCLUDE_FILES = {"App.vue", "main.ts", "main.js", "vite.config.ts", "vite.config.js", "vue.config.js", "router.ts", "router.js"}

    for path in repo_root.rglob("*"):
        if not path.is_file(): continue
        if path.suffix not in ALLOWED_EXTENSIONS: continue
        if path.name in EXCLUDE_FILES: continue
        
        relative_path = path.relative_to(repo_root)
        if any(part in EXCLUDE_DIRS for part in relative_path.parts): continue
        
        in_include_dir = any(part in INCLUDE_DIRS for part in relative_path.parts)
        is_root_file = len(relative_path.parts) == 1
        
        if not (in_include_dir or is_root_file): continue

        selected_files.append({
            "path": str(relative_path).replace("\\", "/"),
            "content": path.read_text(encoding="utf-8", errors="ignore")
        })
    return selected_files

def collect_frontend_files(repo_root: Path) -> List[Dict[str, str]]:
    """
    프론트엔드 레포에서 핵심 파일 선별
    - React / Next / Vue / Svelte 공용
    - 확장자 기준 수집
    - 테스트/빌드/설정 노이즈 제거
    """

    repo_root = Path(repo_root)

    selected_files = []

    # 핵심 확장자
    ALLOWED_EXTENSIONS = {
        ".tsx", ".jsx",   # React / Next
        ".ts", ".js",     # 공통 로직
        ".vue",           # Vue
        ".svelte",        # Svelte
    }

    # 제외 디렉토리 (노이즈)
    EXCLUDE_DIRS = {
        # 기본 노이즈
        "node_modules", ".git",
        "dist", "build", "out",
        ".next", ".turbo", ".vercel",

        # 테스트 / 스토리
        "__tests__", "tests", "test",
        "__mocks__", "mocks",
        "stories", "__stories__",

        # 문서 / 정적 리소스
        "public", "assets", "static",
        "images", "img", "fonts",

        # 기타
        "coverage", ".storybook"
    }

    # 제외 파일 (설정/엔트리성 파일)
    EXCLUDE_FILES = {
        # 빌드/번들 설정
        "next.config.js", "next.config.ts",
        "vite.config.js", "vite.config.ts",
        "webpack.config.js", "webpack.config.ts",
        "babel.config.js", "postcss.config.js",

        # 스타일 설정
        "tailwind.config.js",
        "tailwind.config.ts",

        # 린트/포맷
        "eslint.config.js",
        ".eslintrc.js", ".eslintrc.cjs",
        ".prettierrc.js", ".prettierrc.cjs",

        # 엔트리/부트스트랩 (분석 가치 낮음)
        "main.tsx", "main.jsx",
        "index.tsx", "index.jsx"
    }


    for path in repo_root.rglob("*"):
        if not path.is_file():
            continue

        if path.suffix not in ALLOWED_EXTENSIONS:
            continue
            
        relative_path = path.relative_to(repo_root)
        if any(part in EXCLUDE_DIRS for part in relative_path.parts):
            continue

        if path.name in EXCLUDE_FILES:
            continue

        selected_files.append({
            "path": str(relative_path).replace("\\", "/"),
            "content": path.read_text(encoding="utf-8", errors="ignore")
        })

    return selected_files

#################################################################
# =================================================================
# 4️⃣ AI/ML 파일 선별 (New)
# =================================================================

def collect_ai_files(repo_root: Path) -> List[Dict[str, str]]:
    """AI 레포에서 'AI 핵심' 파일만 선별"""
    repo_root = Path(repo_root)
    selected_files: List[Dict[str, str]] = []
    ALLOWED_EXTENSIONS = {".py", ".ipynb", ".sql", ".yaml", ".yml"}
    INCLUDE_DIR_KEYWORDS = {"data", "dataset", "datasets", "preprocess", "etl", "feature", "model", "models", "train", "training", "inference", "predict", "experiment", "experiments", "pipeline", "pipelines", "airflow", "spark", "kafka", "notebook", "notebooks"}
    EXCLUDE_DIRS = {"__pycache__", ".git", ".venv", "venv", "node_modules", "tests", "test", "logs", "log", "outputs", "results", "tmp", "temp"}
    EXCLUDE_FILES = {"__init__.py", "setup.py", "requirements.txt", "pyproject.toml"}
    FILENAME_KEYWORDS = ["train", "model", "embedding", "feature", "preprocess", "dataset", "pipeline", "inference", "predict", "experiment"]

    for path in repo_root.rglob("*"):
        if not path.is_file(): continue
        if path.suffix not in ALLOWED_EXTENSIONS: continue
        if path.name in EXCLUDE_FILES: continue
        
        relative_path = path.relative_to(repo_root)
        if any(part in EXCLUDE_DIRS for part in relative_path.parts): continue

        dir_hit = any(keyword in part.lower() for part in relative_path.parts for keyword in INCLUDE_DIR_KEYWORDS)
        name_hit = any(keyword in path.name.lower() for keyword in FILENAME_KEYWORDS)

        if not (dir_hit or name_hit): continue

        selected_files.append({
            "path": str(relative_path).replace("\\", "/"),
            "content": path.read_text(encoding="utf-8", errors="ignore")
        })
    return selected_files

### 개별 파일 단위 요약 및 분석
import os


async def summarize_file_with_llm(
    path: str,
    content: str,
    client,
    user_input
) -> dict:
    snippet = make_snippet_for_llm(content)

    prompt = f"""
너는 여러 소스 파일을 분석하여
나중에 하나의 프로젝트 분석 리포트로 합성하기 위한
"부분 분석 결과"를 생성하는 AI다.

중요:
- 이 단계에서는 프로젝트 전체를 단정하거나 요약하지 마라.
- 오직 "이 파일 하나"에서 확인 가능한 정보만 추출하라.
- 사용자가 입력한 텍스트를 바탕으로 분석을 수행하라.

---

## 입력

[파일 경로]
{path}

[파일 내용 일부]
{snippet}

[사용자가 입력한 텍스트]
{user_input}

(주의: 파일 내용은 길이 제한으로 인해 일부만 제공되었을 수 있다)

---

## 분석 목표

이 파일을 분석하여,
최종 프로젝트 분석 리포트에서 아래 항목들을 구성하는 데
사용될 수 있는 "부분 정보"를 JSON 형태로 추출하라.

---

## 추출해야 할 정보 (파일 단위 관점)

### 1. 프로젝트 주제 관련 신호
- 이 파일이 속한 프로젝트의 주제를 직접 단정하지 마라.
- 대신, 프로젝트 주제 추정에 도움이 될 수 있는
  도메인 키워드나 역할 설명을 간접적으로 기록하라.

### 2. 프레임워크 / 라이브러리 신호
- 이 파일에서 확인 가능한 프레임워크를 나열하라.
- 이 파일에서 직접 사용되거나 import된 라이브러리만 기록하라.

### 3. 핵심 기능 후보 (이 파일 기준)
- 이 파일이 수행하는 기능을 1~3개 수준으로 추출하라.
- 각 기능은 "무엇을 하는지"와 "어떻게 구현되었는지"를 분리하여 기록하라.
- 이 파일 하나만으로 판단 가능한 범위까지만 작성하라.
- 각 기능이 실무 또는 채용 관점에서 어떤 개발 역량을 보여주는지 한 문장으로 명확히 서술하라.

### 4. 개선 가능성 신호
- 이 파일 수준에서 관찰 가능한 개선 여지를 기록하라.
- 반드시 일반적인 개발 관점에서의 제안만 포함하라.

---

## 출력 규칙 (매우 중요)

- 반드시 JSON 형식으로만 출력하라.
- 설명 문장, 마크다운, 코드 블록을 절대 포함하지 마라.
- 기술명은 영어로, 설명은 한국어로 작성하라.
- 아래 출력 스키마를 정확히 따르라.

---

## 출력 JSON 스키마 (파일 단위 결과)

{{
  "path": "",
  "project_subject_signals": [],
  "frameworks": [],
  "libraries": [],
  "core_features": [
    {{
      "feature_name": "",
      "feature_description": "",
      "implementation_method": "",
      "job_value": ""
    }}
  ],
  "improvement_suggestions": []
}}
    """
    response = await client.chat.completions.create(
        model='gpt-4o-mini',
        messages=[{"role": "user", "content": prompt}],
        temperature=0.2
    )
    
    raw_text = response.choices[0].message.content 

    result = safe_json_loads(raw_text)
    result["path"] = path
    return result

########################################################################################


### 배치 처리
def split_into_batches(items: list, batch_size: int):
    return [
        items[i:i + batch_size]
        for i in range(0, len(items), batch_size)
    ]
########################################################################################


### 배치 단위 의미 요약
async def summarize_batch_semantic(batch_data: dict, *, client) -> dict:
    summaries = batch_data.get("summaries", [])

    compact = [
        {
            "path": i.get("path", ""),
            "analysis": i
        }
        for i in summaries
    ]
    
    prompt = f"""
너는 여러 개의 "개별 파일 분석 결과(JSON)"를 입력으로 받아,
나중에 하나의 최종 프로젝트 분석 리포트로 합성하기 위한
"배치 단위 중간 요약"을 생성하는 AI다.

---

## 배치 단위에서 해야 할 일

### 1. 프로젝트 주제 후보 정리
- 개별 파일에서 수집된 project_subject_signals를 종합하라.
- 배치 기준으로 프로젝트 주제 후보를 1~3개 수준으로 정리하라.
- 하나의 문장으로 단정하지 말고, 후보 형태로 기록하라.

### 2. 기술 스택 집계
- 배치 내 파일들에서 사용된
  - frameworks
  - libraries
  를 각각 유니크하게 집계하라.

### 3. 핵심 기능 후보 묶기
- 개별 파일의 core_features를 분석하여,
  서로 연관된 기능들을 묶어 배치 단위 핵심 기능 후보로 정리하라.
- 기능 수는 2~5개 이내로 제한하라.
- 각 기능에 대해 다음을 포함하라:
  - feature_name
  - feature_description
  - implementation_method
  - job_value
- implementation_method 설명에서 가능하면 구현한 기술명을 함께 작성하라.  
- 기능 설명은 배치 기준으로 일반화하되, 과도한 추상화는 피하라.

### 4. 개선 방향 신호 통합
- 개별 파일의 improvement_suggestions를 종합하라.
- 중복되는 제안은 하나로 합치고,
  배치 기준에서 의미 있는 개선 방향만 1~3개로 정리하라.

---

## 출력 규칙 (중요)

- 반드시 JSON 형식으로만 출력하라.
- 설명 문장, 마크다운, 코드 블록을 절대 포함하지 마라.
- 아래 출력 스키마를 정확히 따르라.
- 기술명은 영어로, 설명은 한국어로 작성하라.

---

## 출력 JSON 스키마 (배치 단위 결과)

{{
  "batch_id": ""
  "project_subject_candidates": [],
  "frameworks": [],
  "libraries": [],
  "core_features": [
    {{
      "feature_name": "",
      "feature_description": "",
      "implementation_method": "",
      "job_value": ""
    }}
  ],
  "improvement_suggestions": []
}}

---

[입력]
{json.dumps(compact, ensure_ascii=False)}
"""
    response = await client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.2
    )

    # GPT 응답 텍스트 추출
    raw_text = response.choices[0].message.content

    # JSON 안전 파싱
    result = safe_json_loads(raw_text)

    # batch_id는 LLM 판단 대상이 아니므로 코드에서 주입
    result["batch_id"] = batch_data.get("batch_id")

    return result
#######################################################################################



### 배치 단위로 요약된 내용들을 바탕으로 최종 레포 분석에 사용할 프롬프트 구성
def build_final_project_prompt(
    batch_semantic_summaries: list,
    repo_analysis_id: str
) -> str:
    """
    배치 단위 의미 요약들을 입력으로 받아
    최종 프로젝트 분석을 수행하기 위한 프롬프트 생성
    """

    prompt = f"""
너는 개발자 프로젝트 레포지토리를 채용 관점에서 종합 분석하는 AI다.

아래에 제공되는 정보는
하나의 프로젝트를 구성하는 **배치 단위 의미 요약 결과들(JSON)**이다.

각 배치는 개별 파일 분석 결과를 바탕으로 생성되었으며,
서로 다른 기능 또는 도메인이 섞여 있을 수 있다.

---

## 너의 역할

- 배치 요약을 그대로 나열하거나 재서술하지 마라.
- 배치들에 흩어져 있는 단서를 **재조합**하여
  프로젝트 전체를 대표하는 분석 결과를 도출하라.
- 추측이 필요한 경우 과장하지 말고,
  제공된 정보로 합리적으로 판단 가능한 범위까지만 서술하라.

---

## 분석 목표 (반드시 충족)

아래 항목을 모두 포함하는 **최종 프로젝트 분석 결과**를 생성하라.

### 1. 프로젝트 주제
- 이 프로젝트가 어떤 문제를 해결하는 서비스인지
- 어떤 도메인에 속하는 프로젝트인지
- 한 문장으로 명확하게 요약하라.

### 2. 기술 스택
- 배치 요약들에서 확인된 정보를 기반으로
  frameworks와 libraries를 각각 정리하라.
- 실제로 사용 근거가 있는 기술만 포함하라.

### 3. 핵심 기능 정리
- 배치 단위가 아닌 **기능 단위**로 핵심 기능을 재구성하라.
- 유사하거나 중복되는 기능은 하나로 병합하라.
- 핵심 기능은 5개 이상을 반환하라.
- 각 기능에 대해 다음을 반드시 포함하라:
  - feature_name
  - feature_description
  - implementation_method(가능하면 구현한 기술명을 함께 작성)
  - job_value(이 기능 구현을 통해 드러나는 실무/채용 관점의 개발 역량)

### 4. 프로젝트 개선 방향
- 배치 요약에서 언급된 개선 신호를 종합하여
  프로젝트 차원에서 의미 있는 개선 방향만 정리하라.
- 현재 구현을 완전히 부정하지 말고,
  현실적으로 확장·보완 가능한 제안 위주로 작성하라.

---

## 출력 규칙 (절대 준수)

- 반드시 JSON 형식으로만 출력하라.
- 설명 문장, 마크다운, 코드 블록은 절대 포함하지 마라.
- 아래 출력 JSON 스키마를 **그대로** 사용하라.
- 기술명은 영어로, 설명은 한국어로 작성하라.

---

## 출력 JSON 형식

{{
  "project_subject": "",
  "frameworks": [],
  "libraries": [],
  "core_features": [
    {{
      "feature_name": "",
      "feature_description": "",
      "implementation_method": "",
      "job_value": ""
    }}
  ],
  "improvement_suggestions": [],
  "collaboration_style": ""
}}

---

[입력: 배치 단위 의미 요약]
{json.dumps(batch_semantic_summaries, ensure_ascii=False)}

"""
    return prompt
###########################################################################

### 배치 의미 요약들을 바탕으로 프로젝트 최종 분석 수행 (Gemini)
async def analyze_project_from_batches(
    batch_semantic_summaries: list,
    *,
    client,
    repo_analysis_id: str
) -> dict:
    """
    배치 단위 의미 요약들을 입력으로 받아
    Gemini(GMS)를 통해 프로젝트 최종 분석 수행
    """

    # 1️⃣ 프롬프트 구성
    prompt = build_final_project_prompt(
        batch_semantic_summaries=batch_semantic_summaries,
        repo_analysis_id=repo_analysis_id
    )

    response = await client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.2
    )

    # 3️⃣ 응답 텍스트 추출
    raw_text = response.choices[0].message.content

    # 4️⃣ JSON 안전 파싱
    return safe_json_loads(raw_text)

#################################################################



### commit snippet 생성
def build_commit_snippet(commit_data: dict, max_messages: int = 15) -> dict:
    commits = commit_data.get("commits", [])

    authors = sorted({c["author_name"] for c in commits})

    messages = [c["message"] for c in commits]
    sample_messages = (
        messages[: max_messages // 2]
        + messages[-max_messages // 2 :]
    )

    return {
        "total_commits": commit_data.get("total_commits"),
        "authors": authors,
        "sample_messages": sample_messages
    }
##################################################################



### commit 스타일 분석 및 요약 by LLM (Gemini)
async def summarize_commit_style_with_llm(
    commit_summary: dict,
    *,
    client
) -> str:
    prompt = f"""
너는 GitHub 프로젝트의 커밋 메시지를 근거로
프로젝트의 협업 형태와 운영 흔적을 분석하는 AI다.

아래 정보는 하나의 프로젝트에서 수집된 커밋 메시지 요약이다.

[입력]
{commit_summary}

---

## 분석 목적

이 분석은 개발자를 평가하기 위함이 아니라,
이 프로젝트가 협업을 전제로 운영되었는지, 그리고
어떤 방식의 협업 흔적이 있는지를 근거 기반으로 설명하기 위함이다.

---

## 분석 항목

1) 협업 여부
- 서로 다른 작성자의 커밋이 교차하는지

2) 협업 규칙 흔적
- 커밋 메시지의 가독성
- commit convention 준수 여부

---

## 출력 규칙

- 반드시 JSON만 출력
- 설명 문장, 마크다운, 코드 블록 금지
- 설명은 반드시 한국어로 출력

---

## 출력 JSON 스키마

{{
  "collaboration_type": "단독 개발 | 다인 협업",
  "commit_message_quality": {{
    "readability": "",
    "convention_usage": ""
  }}
}}
"""
    response = await client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.2
    )

    return response.choices[0].message.content.strip()
########################################################

async def analyze_commit_style(
    commit_metadata: dict,
    *,
    client=client,
    max_messages: int = 15
) -> dict:
    """
    커밋 메타데이터 → 커밋 스타일 분석(JSON)
    """

    snippet = build_commit_snippet(
        commit_data=commit_metadata,
        max_messages=max_messages
    )

    raw = await summarize_commit_style_with_llm(
        commit_summary=snippet,
        client=client
    )

    return safe_json_loads(raw)

