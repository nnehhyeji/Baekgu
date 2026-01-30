import os
import json
from openai import OpenAI
from dotenv import load_dotenv

# =========================
# 0. 환경 변수 로드
# =========================
load_dotenv()

# =========================
# 1. OpenAI Client 설정
# =========================
client = OpenAI(
    api_key=os.getenv("GMS_API_KEY"),
    base_url=os.getenv("GMS_GPT_BASE_URL")
)

# =========================
# 2. 프롬프트 생성 함수
# =========================
def build_reason_prompt(recruit, project_experience_summary, user_skills):
    return f"""
아래에는 하나의 채용 공고 정보와 한 사용자의 프로젝트 경험 및 기술 스택이 주어진다.

이 공고는 이미 사용자에게 "적합한 공고"로 선별된 상태다.
너의 역할은, **이 사용자가 왜 이 공고에 적합한지**를
채용 담당자의 관점에서 명확하고 설득력 있게 설명하는 것이다.

[작성 규칙]
- 주어진 정보에 기반하여 연결 근거를 설명하라
- 사용자에 대한 정보는 공고 정보가 아닌, 사용자 프로젝트 경험 요약과 사용자 기술 스택만 참고하라.
- 나열식이 아니라 문장 형태로 1문장 ~ 2문장 분량으로 작성하라
- 너무 추상적인 표현은 피하고, 실제 업무 및 기술 연결을 중심으로 작성하라
- 출력은 JSON 형식만 허용한다
- 키는 반드시 "reason" 하나만 사용하라

---

[채용 공고 정보]
직무: {recruit["job_role"]}

공고 내용:
{chr(10).join("- " + item for item in recruit["job_info"])}

---

[사용자 프로젝트 경험 요약]
{chr(10).join("- " + item for item in project_experience_summary)}

---

[사용자 기술 스택]
{", ".join(user_skills)}

---

위 정보를 바탕으로,
이 사용자가 왜 이 채용 공고에 적합한지 설명하라.
"""

# =========================
# 3. reason 생성 함수
# =========================
def generate_reason(recruit, project_experience_summary, user_skills):
    prompt = build_reason_prompt(
        recruit,
        project_experience_summary,
        user_skills
    )

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {
                "role": "system",
                "content": "You are a strict JSON-only assistant. Do not output anything except valid JSON."
            },
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0.3
    )

    content = response.choices[0].message.content.strip()

    try:
        return json.loads(content)
    except json.JSONDecodeError as e:
        raise ValueError(f"JSON 파싱 실패:\n{content}") from e

# =========================
# 4. 실행 예시
# =========================
if __name__ == "__main__":
    recruit = {
        "job_role": "웹 프론트엔드 개발",
        "job_info": [
            "NHN Cloud UI 컴포넌트 라이브러리 개발",
            "NHN Cloud 웹 서비스 개발",
            "프론트엔드 개발 및 운영 경력 6년 이상 또는 이에 준하는 역량 보유",
            "JavaScript, HTML, CSS를 활용한 프론트엔드 개발 경험",
            "프론트엔드 기술의 내부 동작 원리에 대한 이해 및 관심",
            "React와 TypeScript를 활용한 SPA 개발 경험",
            "다양한 종류의 프론트엔드 테스트 경험",
            "UI와 UX의 중요성을 인지하고 사용자 중심 경험을 고려한 개발 역량",
            "협업 과정에서 원활한 커뮤니케이션을 통해 문제를 정의하고 해결한 경험",
            "주도적으로 업무를 이끌어 나간 경험",
            "브라우저 렌더링 원리에 대한 이해",
            "React 등 주요 프론트엔드 개발 스택의 동작 원리 이해",
            "프론트엔드 성능 최적화를 위한 학습 및 개선 시도 경험"
        ]
    }

    project_experience_summary = [
        "월별 지출 및 결제 내역을 조회하는 대시보드 화면을 React로 구현",
        "사용자 목표 저축 설정 및 조회 기능을 UI 컴포넌트 단위로 구현",
        "자동이체 알림 설정을 위한 토글 UI 및 상태 관리 로직 구현",
        "백엔드 API와 연동하여 비동기 데이터 로딩 및 에러 처리 구현",
        "공통 레이아웃과 재사용 가능한 UI 컴포넌트를 설계 및 적용"
    ]

    user_skills = [
        "JavaScript (ES6+)",
        "TypeScript",
        "React",
        "Next.js",
        "HTML5 / CSS3",
        "Styled-components 또는 CSS Module",
        "상태 관리 (Redux, Zustand, Context API)",
        "REST API 연동 (Axios, Fetch)",
        "비동기 처리 및 로딩/에러 UI 처리",
        "웹 접근성 및 반응형 UI 구현"
    ]

    result = generate_reason(
        recruit,
        project_experience_summary,
        user_skills
    )

    print(json.dumps(result, ensure_ascii=False, indent=2))


''' 2문장 버전
{
  "reason": "사용자는 Java와 Spring Boot를 활용한 웹 서비스 개발 경험이 풍부하며, 
  REST API 개발 및 RDBMS 사용에 능숙하여 다우데이타 키움페이의 백오피스 및 정산 API 연동 개발에 즉시 
  기여할 수 있습니다. 또한, Spring Security를 통한 인증 및 인가 기능 구현 경험과 AWS 클라우드 환경에서의 
  서버 관리 경험은 서비스 운영 이슈 분석 및 개선, 그리고 성능 개선 업무에 큰 도움이 될 것입니다."
}
'''