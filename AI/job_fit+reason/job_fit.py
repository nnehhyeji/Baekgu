'''
1. 유저 입력(기술스택 + 프로젝트 경험 문장)을 하나의 텍스트로 합침
2. 공고 입력(자격요건+담당업무 문장)을 하나의 텍스트로 합침
3. 둘 다 SKILL_SYNONYMS 사전을 돌면서 “이 공고/유저 텍스트 안에 'alias'가 등장하나?”를 검사
4. 등장하면, 그 alias가 속한 상위 개념 key를 set에 넣음
5. 유저 set ∩ 공고 set(교집합)을 구하고, 교집합 크기 / 공고 set 크기 * 100으로 점수 계산
'''

recruit = {
      "job_role": "데이터사이언스",
      "job_info": [
        "현업의 문서 기반 업무 프로세스를 분석하고 문제를 정의해 실제 개선으로 이어지는 실무 중심의 프로젝트 수행",
        "스캔문서, PDF, 이미지 등 비정형 문서 데이터 수집, 정제 및 라벨링",
        "Azure Document intelligence를 활용한 문서 처리 파이프라인 구성 및 테스트 지원",
        "OCR 추출 정확도 평가 및 오류 유형 분석",
        "문서 전처리 및 OCR 결과 후처리 가이드 제작 및 개선안 도출",
        "프로젝트 산출물 정리 및 문서화, 내부 공유 세션 진행",
        "정규 4년제 대학(학사) 재학/휴학/졸업자",
        "Python 활용 능력 (기초 수준)",
        "기술문서/리포트 작성 능력",
        "책임감, 적극성, 긍정적 태도",
        "빠르게 학습하고 적응하는 역량",
        "문제해결력, 의사소통 역량",
        "컴퓨터공학, 산업공학, 통계, 데이터사이언스 등 관련 전공자",
        "VOCR/문서 처리 관련 경험",
        "이미지 처리와 관련된 기초 경험",
        "텍스트 후처리, 정규화 관련 경험",
        "LLM, VLM 사용 경험",
        "보험/금융 도메인에 대한 관심 또는 관련 경험"
      ]
}




######
project_experience_summary = [
    "정형 및 비정형 데이터를 수집하여 분석용 데이터셋으로 정제 및 전처리",
    "텍스트 데이터를 기반으로 임베딩 벡터를 생성하고 유사도 비교 로직 구현",
    "머신러닝 모델 학습을 위한 Feature Engineering 및 데이터 분할 수행",
    "간단한 분류 모델을 학습시키고 성능 지표(Accuracy, F1-score 등)를 통해 평가",
    "모델 결과 및 데이터 분석 내용을 리포트로 정리하여 인사이트 도출"
]

user_skills = [
    "Python",
    "Pandas / NumPy",
    "LLM",
    "데이터 전처리 및 Feature Engineering",
    "머신러닝 기초 (분류, 회귀)",
    "모델 평가 지표 이해 (Accuracy, Precision, Recall, F1-score)",
    "Scikit-learn",
    "텍스트 데이터 처리 (Tokenization, Vectorization)",
    "임베딩 기반 유사도 계산",
    "기본적인 통계 분석",
    "모델 결과 해석 및 리포트 작성"
]

SKILL_SYNONYMS = {

    # =====================================================
    # Backend / Core Tech (점수 계산용)
    # =====================================================
    "backend": [
        "backend", "back-end", "백엔드",
        "서버", "서버 개발", "서버 사이드",
        "웹 서비스", "api 서버", "서비스 개발", "트랜잭션"
    ],
        
    "java": [
        "java", "자바", "jakarta ee", "j2ee"
    ],

    "spring": [
        "spring", "spring boot", "spring framework",
        "spring mvc", "spring data jpa",
        "스프링", "스프링 부트", "스프링 프레임워크"
    ],

    "nodejs": [
        "node", "node.js", "nodejs",
        "express", "nestjs"
    ],

    "backend_python": [
        "django", "fastapi", "flask"
    ],

    "python": [
        "python", "파이썬"
    ],

    "api": [
        "rest api", "restful api", "http api",
        "api 개발", "api 설계", "api 연동",
        "인터페이스 개발"
    ],

    "rdbms": [
        "rdbms", "mysql", "postgresql", "oracle",
        "mariadb", "mssql", "sql", "erd",
        "데이터베이스", "db", "관계형 데이터베이스"
    ],

    "nosql": [
        "redis", "mongodb", "dynamodb",
        "nosql", "인메모리 db"
    ],

    "orm": [
        "jpa", "hibernate", "mybatis",
        "querydsl", "orm"
    ],

    "security": [
        "spring security", "jwt", "oauth", "oauth2",
        "인증", "인가", "보안", "권한 관리",
        "로그인", "회원 인증"
    ],

    "infra": [
        "nginx", "apache", "tomcat", "was",
        "웹 서버", "서버 운영", "리눅스",
        "배포 환경"
    ],

    "cloud": [
        "aws", "ec2", "rds", "s3",
        "gcp", "azure", "cloud",
        "클라우드", "클라우드 환경"
    ],

    "container": [
        "docker", "container",
        "kubernetes", "k8s",
        "도커", "컨테이너"
    ],

    "ci/cd": [
        "ci/cd", "jenkins", "github actions",
        "gitlab ci", "배포 자동화",
        "파이프라인"
    ],

    "version_control": [
        "git", "svn", "github", "gitlab",
        "형상 관리", "버전 관리"
    ],

    # =====================================================
    # Frontend (점수 계산용)
    # =====================================================
    "frontend": [
        "frontend", "front-end", "프론트엔드",
        "웹 프론트", "ui 개발", "화면 개발", "spa", 
    ],

    "javascript": [
        "javascript", "js", "자바스크립트"
    ],

    "typescript": [
        "typescript", "ts", "타입스크립트"
    ],

    "html": [
        "html", "html5"
    ],

    "css": [
        "css", "css3", "scss", "sass",
        "styled-components", "tailwind",
        "스타일링"
    ],

    "react": [
        "react", "react.js", "next.js", "nextjs",
        "리액트"
    ],

    "vue": [
        "vue", "vue.js", "nuxt", "nuxt.js",
        "뷰", "뷰js"
    ],

    "state_management": [
        "redux", "recoil", "mobx", "vuex",
        "zustand", "상태 관리"
    ],

    "frontend_build": [
        "webpack", "vite", "babel", "번들링"
    ],

    "uiux": [
        "ui", "ux", "ui/ux",
        "웹 접근성", "웹 표준",
        "반응형", "responsive",
        "사용자 경험"
    ],

    # =====================================================
    # AI / Data / ML (점수 계산용)
    # =====================================================


    "data_analysis": [
        "data analysis", "데이터 분석",
        "eda", "인사이트 도출",
        "정량 분석"
    ],

    "feature_engineering": [
        "feature engineering", "피처 엔지니어링",
        "전처리", "데이터 정제", "데이터 처리", "데이터 가공",
        "파생 변수", "스케일링", "정규화"
    ],


    "ml_modeling": [
        "machine learning", "ml",
        "머신러닝",
        "모델링", "모델 학습",
        "scikit-learn", "xgboost", "lightgbm"
    ],

    "model_evaluation": [
        "accuracy", "precision", "recall",
        "f1", "f1-score",
        "모델 평가", "성능 평가"
    ],

    "dl": [
        "deep learning", "dl",
        "딥러닝",
        "tensorflow", "pytorch", "keras"
    ],

    "nlp": [
        "nlp", "자연어 처리",
        "텍스트 분석",
        "transformer", "bert", "gpt"
    ],

    "cv": [
        "computer vision", "cv",
        "이미지 처리", "영상 처리",
        "opencv", "ocr", "vision"
    ],

    "llm": [
        "llm", "large language model",
        "생성형 ai", "생성 ai",
        "openai", "chatgpt", "프롬프트"
    ],

    "bigdata": [
        "spark", "hadoop", "kafka",
        "flink", "대용량 데이터",
        "스트리밍 처리"
    ],

    "vector": [
        "embedding", "벡터",
        "vector db", "faiss",
        "chroma", "pinecone"
    ],

    # =====================================================
    # 업무 / 역할 시그널
    # =====================================================
    "dx": [
        "dx", "digital transformation",
        "디지털 전환", "ai/dx", "dx 과제"
    ],

    "research": [
        "리서치", "research",
        "트렌드 분석", "트렌드 리서치",
        "시장 조사", "조사 분석"
    ],

    "system_support": [
        "시스템 개발 지원",
        "업무 시스템 지원",
        "시스템 운영 지원",
        "개발 지원"
    ],

    "data_warehouse": [
        "dw", "dm",
        "data warehouse", "data mart",
        "데이터 웨어하우스", "데이터 마트"
    ],

    "data_modeling": [
        "db 모델링", "data modeling",
        "데이터 모델링"
    ],

    "ai_operation": [
        "ai 서비스",
        "ai 서비스화",
        "ai 운영",
        "모델 운영",
        "서비스 적용"
    ],

    "IT": [
        # 전통 IT
        "컴퓨터공학",
        "컴퓨터과학",
        "소프트웨어공학",
        "소프트웨어학",
        "정보공학",
        "전산학",
        "정보통신공학",

        # 시스템 / 전자
        "전자공학",
        "전기전자공학",

        # 데이터 / AI
        "인공지능",
        "AI",
        "데이터사이언스",
        "데이터과학",
        "통계학",
        "응용통계학",

        # 기타
        "산업공학"
    ],
}

import re
from typing import List, Set


# =====================================================
# 공통 텍스트 정규화
# =====================================================
def normalize_text(text: str) -> str:
    """
    - 소문자 변환
    - 영문/숫자/한글 외 문자 제거
    - 공백 정규화
    """
    text = text.lower()
    text = re.sub(r"[^a-z0-9가-힣]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


# =====================================================
# 스킬 리스트 / 문장 리스트 공통 정규화
# =====================================================
def normalize_skills_from_text(text_list: List[str]) -> Set[str]:
    """
    기술 스택 리스트 or 프로젝트 경험 문장 리스트를 받아
    SKILL_SYNONYMS 기준으로 개념 단위 set 반환
    """
    normalized = set()
    merged_text = normalize_text(" ".join(text_list))

    for key, aliases in SKILL_SYNONYMS.items():
        for alias in aliases:
            alias_norm = normalize_text(alias)
            if alias_norm in merged_text:
                normalized.add(key)
                break

    return normalized


# =====================================================
# 유저 최종 스킬 정규화
# =====================================================
def build_user_skill_profile(
    user_skills: List[str],
    project_experience_summary: List[str]
) -> Set[str]:
    """
    - user_skills (기술 스택)
    - project_experience_summary (자연어 경험)
    를 동일한 기준으로 정규화 후 합집합 반환
    """
    skill_from_stack = normalize_skills_from_text(user_skills)
    skill_from_experience = normalize_skills_from_text(project_experience_summary)

    return skill_from_stack | skill_from_experience


# =====================================================
# 공고 자격 요건 / 담당 업무에서 요구 스킬 추출
# =====================================================
def extract_required_skills(job_text_list: List[str]) -> Set[str]:
    """
    공고의 자격요건/담당업무 문장 리스트를 받아
    SKILL_SYNONYMS 기준으로 요구 스킬 set 반환
    """
    return normalize_skills_from_text(job_text_list)


# =====================================================
# 적합도 점수 계산
# =====================================================
def calculate_fit_score(
    user_skill_set: Set[str],
    job_required_skill_set: Set[str]
) -> float:
    # 1. IT 직무가 아닐 가능성 컷
    if len(job_required_skill_set) < 2:
        return 0.0

    matched = user_skill_set & job_required_skill_set
    score = (len(matched) / len(job_required_skill_set)) * 100
    return round(score, 2)



# =====================================================
# 실행부
# =====================================================
if __name__ == "__main__":

    # 1. 유저 스킬 프로파일 생성
    user_skill_profile = build_user_skill_profile(
        user_skills=user_skills,
        project_experience_summary=project_experience_summary
    )

    # 2. 공고 요구 스킬 추출
    job_required_skills = extract_required_skills(
        recruit["job_info"]  # 담당업무 / 자격요건 텍스트 리스트
    )

    # 3. 적합도 계산
    fit_score = calculate_fit_score(
        user_skill_set=user_skill_profile,
        job_required_skill_set=job_required_skills
    )

    # 4. 출력
    print("유저 스킬(정규화):", user_skill_profile)
    print("공고 요구 스킬:", job_required_skills)
    print("매칭 스킬:", user_skill_profile & job_required_skills)
    print("적합도 점수:", fit_score)


'''
유저 스킬(정규화): {'infra', 'api', 'ci/cd', 'cloud', 'java', 'nosql', 'security', 'version_control', 'rdbms', 'orm', 'container', 'spring'}
공고 요구 스킬: {'api', 'java', 'version_control', 'rdbms', 'backend', 'spring'}
매칭 스킬: {'api', 'java', 'version_control', 'rdbms', 'spring'}
적합도 점수: 83.33
'''
