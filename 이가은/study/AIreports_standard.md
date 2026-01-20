< 협업 관련 >

- git API를 통해 수집할 데이터 목록 (검증 전)
    
    ## 1️⃣ Pull Request (협업의 핵심 증거)
    
    ### 📌 API
    
    ```
    GET /repos/{owner}/{repo}/pulls?state=all
    
    ```
    
    ### 📌 반드시 뽑아야 할 필드
    
    | 필드 | 의미 | 협업 어필 포인트 |
    | --- | --- | --- |
    | `number` | PR 번호 | 이슈/PR 연결 |
    | `user.login` | PR 작성자 | 본인 vs 팀원 |
    | `title` | PR 제목 | 기능 단위 개발 |
    | `body` | PR 설명 | 협업 커뮤니케이션 수준 |
    | `created_at` | 생성 시점 | 개발 흐름 |
    | `merged_at` | 머지 여부 | 리뷰 기반 개발 |
    | `merge_commit_sha` | 머지 커밋 | PR 기반 개발 증거 |
    | `comments` | PR 코멘트 수 | 소통량 |
    | `review_comments` | 코드리뷰 수 | 리뷰 활성도 |
    
    ### 📌 가공 지표 (중요)
    
    - **PR 비율** = PR 수 / 전체 커밋 수
    - **평균 PR 설명 길이**
    - **머지된 PR 비율**
    
    👉 이 3개만 있어도 “회사형 개발” 인증됨
    
    ---
    
    ## 2️⃣ Code Review (진짜 협업 상위 지표)
    
    ### 📌 API
    
    ```
    GET /repos/{owner}/{repo}/pulls/{pull_number}/reviews
    GET /repos/{owner}/{repo}/pulls/{pull_number}/comments
    
    ```
    
    ### 📌 필드
    
    | 필드 | 의미 |
    | --- | --- |
    | `user.login` | 리뷰 작성자 |
    | `state` | APPROVED / COMMENTED / CHANGES_REQUESTED |
    | `body` | 리뷰 내용 |
    | `submitted_at` | 리뷰 시점 |
    | `path` | 리뷰한 파일 |
    | `line` | 코드 라인 |
    
    ### 📌 가공 지표
    
    - 작성한 리뷰 수
    - 받은 리뷰 수
    - **의미 있는 리뷰 비율**
        
        (body 길이 > N)
        
    
    👉 **이건 “팀에서 일해본 개발자”의 결정타**
    
    ---
    
    ## 3️⃣ Commit (컨벤션 & 팀 규칙 준수)
    
    ### 📌 API
    
    ```
    GET /repos/{owner}/{repo}/commits
    
    ```
    
    ### 📌 필드
    
    | 필드 | 의미 |
    | --- | --- |
    | `commit.message` | 커밋 메시지 |
    | `author.login` | 작성자 |
    | `commit.author.date` | 시간 |
    | `parents.length` | 머지 커밋 여부 |
    
    ### 📌 분석 포인트
    
    - 커밋 메시지 prefix (feat/fix/docs 등)
    - 이슈 번호 포함 여부 (`#12`)
    - 팀원과 패턴 유사도
    
    ### 📌 가공 지표
    
    - **컨벤션 일치도 %**
    - 단일 커밋 vs PR 머지 커밋 비율
    
    ---
    
    ## 4️⃣ Issue (기획 + 논의 협업 증거)
    
    ### 📌 API
    
    ```
    GET /repos/{owner}/{repo}/issues?state=all
    
    ```
    
    > ⚠️ PR도 Issue로 포함됨 → pull_request 필드로 구분
    > 
    
    ### 📌 필드
    
    | 필드 | 의미 |
    | --- | --- |
    | `number` | 이슈 번호 |
    | `user.login` | 생성자 |
    | `title` | 이슈 요약 |
    | `body` | 논의 내용 |
    | `labels[].name` | bug / feature |
    | `comments` | 토론량 |
    | `closed_at` | 해결 여부 |
    
    ### 📌 PR 연결 여부
    
    - PR body에 `Fixes #12`
    - 커밋 메시지에 `#12`
    
    👉 **이슈 → 논의 → PR → 머지**
    
    👉 이 흐름 자체가 협업 증명
    
    ---
    
    ## 5️⃣ 파일/문서 (팀 온보딩 & 협업 성숙도)
    
    ### 📌 API
    
    ```
    GET /repos/{owner}/{repo}/contents
    
    ```
    
    ### 📌 체크 대상
    
    - README.md
    - CONTRIBUTING.md
    - PR_TEMPLATE.md
    - ISSUE_TEMPLATE/
    
    ### 📌 가공 지표
    
    - 협업 문서 존재 여부 (Boolean)
    - 문서 작성 기여자
    
    ---
    
    ## 6️⃣ 팀 협업 구조 분석 (고급)
    
    ### 📌 API
    
    ```
    GET /repos/{owner}/{repo}/contributors
    
    ```
    
    ### 📌 필드
    
    | 필드 | 의미 |
    | --- | --- |
    | `login` | 팀원 |
    | `contributions` | 커밋 수 |
    
    ### 📌 추가 분석
    
    - 파일별 기여도
    - PR 작성 영역 (도메인)
    
    👉 **“이 사람은 인증/백엔드 담당” 같은 역할 추론 가능**
    
- AI 분석 후 제시할 결과 정보
    
    <협업 - 수집 정보 : 성훈, 가은>
    
    1. PR(Pull Request) 활동
    - PR 개수 (혼자 push vs PR 비율)
    - PR에 남긴 설명 길이
    - PR에 달린 코멘트 수
    1. 코드 리뷰 흔적 (본인이 남긴 리뷰)
    - 남의 코드에 코멘트 달았는지
    - 단순 LGTM 말고 구체적인 리뷰인지
    1. 커밋 컨벤션 일관성 (팀 규칙 준수)
    - feat / fix / refactor / docs 등
    - 팀원들과 형식이 비슷한지
    - 커밋 메시지에 이슈 번호 연동 여부
    1. 협업 문서 (README / Wiki / PR Template)
    - [README.md](http://readme.md/)
    - 다른 md 파일
    1. 역할 분담 흔적
    - 본인 PR이 특정 도메인에 집중됨
    - 인프라 / 백엔드 / API / 인증 등
    
    <협업 - 어필 포인트 : 경진>
    
    - 위 정보를 바탕으로 현재 사용자가 특히 잘 되어 있는 포인트 추출
    - 해당 포인트를 취준 시 어필 (구체적이고, 명시적인.. )
    
    <예시>
    **json이면**
    팀 규모: 4명
    전체 커밋: 210
    PR: 34개
    PR 비율: 72%
    머지된 PR: 32개 (94%)
    평균 PR 설명 길이: 480자
    PR 평균 리뷰 수: 2.1
    작성한 코드 리뷰: 41회
    받은 코드 리뷰: 38회
    CHANGES_REQUESTED 경험: 9회
    Issue 생성: 27개
    Issue → PR 연결률: 81%
    컨벤션 일치도: 92%
    머지 커밋 비율: 76%
    README / PR Template / Issue Template 존재
    주 기여 영역: 인증, API, DB 스키마
    
    **줄글이면**
    4인 팀 프로젝트에서 총 34개의 Pull Request를 생성하며 기능 단위로 개발을 진행했습니다.
    전체 커밋의 72%를 PR 기반으로 관리했고, 모든 PR은 코드 리뷰 후 병합하는 방식을 유지했습니다.
    PR 설명은 평균 480자 이상으로 작성해 변경 배경과 의도를 명확히 공유했습니다.
    
    팀원의 PR에 총 41회의 코드 리뷰를 남기며 로직과 구조 개선에 참여했고, 사용자 님의 PR 역시 38회의 리뷰를 받으며 9차례의 수정 요청을 반영했습니다.
    
    모든 기능은 GitHub Issue를 통해 관리했으며, 이슈의 81%를 PR과 연결해 작업 흐름을 기록으로 남겼습니다.
    인증과 API 설계를 주 담당 영역으로 맡아 팀 내 역할 분담 하에 협업을 진행했습니다.
    

< 주요 기능 >

- 주요 기능에 대한 AI 분석 결과 정보
    
    **뿌려줬으면 하는 정보 목록 :** 
    
    1. 해당 프로젝트의 주요 기능
    2. 해당 기능을 사용자가 어떤 기술 스택을 활용해서, 어떤 방식으로 구현했는지
    3. 현재 현업에서 스탠다드하게 사용하는 방식과 비교
    4. 해당 기능이 잘 구현된 포인트 (어필 포인트)
    5. 해당 기능을 향후 어떤 식으로 디벨롭하면 좋을지

**프롬포트 :** 

```sql
나는 IT 기업 취준생이야.
그리고 이 프로젝트는 내가 개발한 프로젝트야.
해당 프로젝트 전체를 최대한 자세히 분석하고

1. 해당 프로젝트의 주요 기능
2. 기능 별로 어떤 기술 스택을 활용해서, 어떤 방식으로 구현했는지 분석
3. 현재 현업에서 해당 기능 구현 시 스탠다드하게 사용하는 방식과 비교
4. 내 코드에서 해당 기능이 잘 구현된 포인트 (취준 시 어필 포인트)
5. 해당 기능을 향후 어떤 식으로 디벨롭하면 좋을지

위에 내가 제시한 목록을 최대한 자세히, 정확한 정보로 제시해주면 좋겠어. 
불확실한 정보는 제외하고, 확실한 정보만으로 명확하게 분석해서 알려줘.
```

**위 프롬포트를 기반, 커서의 분석 결과 :** 

전체 파일 확인 원하면 저한테 오세욥….
## 2. 기능별 기술 스택 및 구현 방식
### 2.1 인증/인가 시스템

#### 기술 스택
- **Spring Security 6.x**: 인증/인가 프레임워크
- **JWT (JJWT 0.11.5)**: 토큰 생성 및 검증
- **Redis**: Refresh Token 저장소
- **BCrypt**: 비밀번호 해싱

#### 구현 방식
```java
// JWT Filter를 통한 자동 토큰 검증
- JwtAuthenticationTokenFilter extends OncePerRequestFilter
- Access Token 만료 시 Refresh Token으로 자동 재발급
- IP 주소를 JWT 클레임에 포함하여 보안 강화
- Refresh Token은 Redis Hash 구조로 저장 (token, ip 필드)
```

**주요 특징**:
- Access Token: HTTP Header (Authorization: Bearer {token})
- Refresh Token: HTTP Cookie (httpOnly, secure)
- Redis에서 Refresh Token과 IP를 함께 검증
- 로그아웃 시 Redis에서 Refresh Token 삭제


## 3. 현업 표준 방식과 비교
### 3.1 인증/인가 시스템

#### 현업 표준
- **OAuth 2.0 / OIDC**: 외부 인증 제공자 활용
- **JWT + Refresh Token**: 일반적 (본 프로젝트와 유사)
- **Redis**: Refresh Token 저장 (표준)

#### 본 프로젝트 vs 현업
| 항목 | 본 프로젝트 | 현업 표준 | 평가 |
|------|------------|----------|------|
| 토큰 방식 | JWT AT + RT | 동일 | ✅ 표준 준수 |
| RT 저장소 | Redis | Redis | ✅ 표준 준수 |
| IP 검증 | JWT 클레임 포함 | 선택적 | ✅ 보안 강화 |
| 토큰 전달 | Header + Cookie | 동일 | ✅ 표준 준수 |
| OAuth | 미구현 | 권장 | ⚠️ 향후 추가 |

**개선점**:
- OAuth 2.0 연동 (소셜 로그인)
- 토큰 갱신 엔드포인트 분리
- Rate Limiting 추가

### 4.1 보안 강화
✅ **IP 기반 토큰 검증**: Refresh Token에 IP 주소를 포함하여 탈취 시 무효화
✅ **httpOnly Cookie**: XSS 공격 방지
✅ **BCrypt 해싱**: 비밀번호 안전 저장
✅ **권한 검증**: Spring Security + AOP 이중 검증

**취준 시 어필**:
- "보안을 고려한 설계 능력을 보여주는 프로젝트입니다."
- "Refresh Token 탈취 시나리오를 고려하여 IP 검증을 추가했습니다."

#### 5.2.1 OAuth 2.0 소셜 로그인
**목적**: 사용자 편의성 향상
**구현**:
- Google, GitHub, Naver OAuth 연동
- 기존 JWT 방식과 통합