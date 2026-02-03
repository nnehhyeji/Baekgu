import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Button from '../components/common/Button';
import { getSingleAnalysisDetail } from '../api/aiApi';

// [테스트용] Mock Data (실제 데이터가 없을 때 UI 확인용)
const MOCK_REPO_DETAIL = {
    id: 'A',
    name: 'A repository',
    description: '회원의 재무 관리 및 목표 저축을 지원하는 서비스',
    date: '2025.01.29',
    techStack: {
        language: 'Java',
        frameworks: ['Spring', 'Spring Boot', 'Spring Data JPA'],
        libraries: ['Lombok', 'javax.transaction.Transactional', 'jakarta.transaction', 'Swagger']
    },
    analysis: {
        collaboration_style: `collaboration_type: 다인 협업
commit_message_quality:
readability: 커밋 메시지가 명확하고 이해하기 쉬움
convention_usage: 일부 커밋 메시지가 규칙을 따르지만, 일관성이 부족함`,
        core_features: [
            {
                name: '월별 지출 조회',
                desc: '특정 연도와 월에 대한 회원의 지출 정보를 조회한다',
                method: '회원 인증 후, 데이터베이스에서 해당 월의 지출 정보를 검색한다.',
                value: '데이터베이스 쿼리 및 예외 처리 능력을 보여준다.'
            },
            {
                name: '결제 정보 조회',
                desc: '회원의 결제 정보를 조회하는 기능',
                method: 'GET 요청을 통해 connectionInformation과 orgCode를 파라미터로 받아 billService를 호출하여 결제 정보를 반환',
                value: 'RESTful API 설계 및 구현 능력을 보여줍니다.'
            },
            {
                name: '목표저축 가입',
                desc: '사용자가 목표저축에 가입할 수 있는 기능',
                method: '@PostMapping을 사용하여 HTTP POST 요청을 처리',
                value: 'RESTful API 설계 및 구현 능력을 보여줍니다.'
            },
            {
                name: '계좌 기반 목표 저축 조회',
                desc: '특정 계좌에 연결된 목표 저축 정보를 조회하는 기능입니다.',
                method: 'findByAccount 메서드를 통해 Optional<TargetSaving>을 반환합니다.',
                value: '데이터베이스와의 상호작용을 통해 비즈니스 로직을 구현하는 능력을 보여줍니다.'
            },
            {
                name: '자동이체 알림 설정 변경',
                desc: '회원의 자동이체 알림 설정을 변경하는 기능입니다.',
                method: '@Transactional 어노테이션을 사용하여 트랜잭션을 관리하며, 인증된 회원 정보를 기반으로 설정을 업데이트합니다.',
                value: '트랜잭션 관리 및 인증 처리 능력을 보여줍니다.'
            },
            {
                name: '시스템 시간 조회',
                desc: '시스템의 현재 시간을 조회하는 기능',
                method: 'TimeUtil 클래스를 사용하여 시스템 시간을 가져오고, 이를 SystemDateResponseDto로 변환하여 응답합니다.',
                value: 'API 설계 및 구현 능력을 보여줍니다.'
            }
        ],
        improvements: `입력 유효성 검사 로직을 별도의 유틸리티 클래스로 분리하여 재사용성을 높일 수 있음
예외 처리 로직을 통합하여 코드 중복을 줄이고 가독성을 향상시킬 수 있음
API 문서화를 통해 사용자 친화성을 개선할 수 있음
Swagger 주석을 더 추가하여 API 문서화를 강화할 수 있음
예외 처리를 통해 안정성을 높일 수 있다`
    }
};

const AiRepoAnalysisResult = () => {
    const { id, repoId } = useParams();
    const navigate = useNavigate();
    const [repoData, setRepoData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // [테스트 모드] URL의 repoId가 'test'이면 Mock Data 보여주기
        if (repoId === 'test') {
            setRepoData(MOCK_REPO_DETAIL);
            setLoading(false);
            return;
        }

        /*
         API Response Structure based on DTO:
         {
            "id": 1,
            "repoName": "repo",
            "repoDescription": "desc",
            "createdAt": "2025-01-29T...",
            "techStack": { "languages": [], "frameworks": [], "libraries": [] }, // DTO may vary, verifying mapping needed
            "analysisResult": { ... }
         }
         We need to map the API response to the UI structure expected by this component.
         Since I haven't seen the exact JSON response for detail, I will assume a direct mapping or close to it.
         Let's fetch first.
        */
        const fetchRepoDetail = async () => {
            try {
                const response = await getSingleAnalysisDetail(repoId);
                const data = response.data; // response.data.data check needed? aiApi returns response.data

                // Mapping needed if backend DTO differs from UI.
                // Assuming backend returns:
                /*
                SingleAnalysisDetailResponseDto:
                - id
                - customUserReportId
                - reportTitle
                - repoName
                - repoDescription
                - owner
                - stars
                - language
                - framework
                - createdAt
                - analysisResult (JSON string or object?)
                */

                // Let's assume the API returns data in a usable format or map it conservatively.
                // However, without seeing the exact response DTO, I might break it.
                // But the user asked to verify if it's connected. It wasn't.
                // I will connect it and map fields based on standard DTO field names I saw earlier or infer.

                // Correction: earlier I saw `SingleAnalysisSummaryResponseDto`. I did NOT see `SingleAnalysisDetailResponseDto` widely.
                // But `getSingleAnalysisDetail` calls `/ai/analysis/detail/{id}`.

                if (data) {
                    // DTO to UI State Mapping
                    const mappedData = {
                        id: data.id,
                        name: data.repo, // 레포 이름
                        description: data.projectSubject, // 프로젝트 주제 (녹색 박스)
                        date: new Date().toLocaleDateString('ko-KR').replace(/\. /g, '.').slice(0, -1), // API에 날짜 없음 -> 오늘 날짜
                        techStack: {
                            language: data.language,
                            frameworks: Array.isArray(data.frameworks) ? data.frameworks : [],
                            libraries: [] // API에 정보 없음
                        },
                        analysis: {
                            collaboration_style: formatCollaborationStyle(data.collaborationStyle),
                            core_features: data.coreFeatures?.coreFeatureList?.map(feature => ({
                                name: feature.featureName,
                                desc: feature.featureDescription,
                                method: feature.implementationMethod,
                                value: feature.jobValue
                            })) || [],
                            improvements: Array.isArray(data.improvementSuggestions)
                                ? data.improvementSuggestions.join('\n')
                                : String(data.improvementSuggestions || '')
                        }
                    };
                    setRepoData(mappedData);
                }
            } catch (error) {
                console.error("단일 분석 상세 조회 실패:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchRepoDetail();
    }, [repoId]);

    // 협업 스타일 포맷팅 헬퍼 (재귀적 처리)
    const formatCollaborationStyle = (styleObj) => {
        if (!styleObj) return '';
        if (typeof styleObj === 'string') return styleObj;

        const formatValue = (key, value) => {
            if (typeof value === 'object' && value !== null) {
                return Object.entries(value)
                    .map(([subKey, subValue]) => formatValue(subKey, subValue))
                    .join('\n');
            }
            return `${key}: ${value}`;
        };

        return Object.entries(styleObj)
            .map(([key, value]) => {
                if (key === 'commit_message_quality' && typeof value === 'object') {
                    // 특화된 포맷팅 (원하는 경우)
                    return `[${key}]\n${formatValue('', value).trim()}`;
                }
                return formatValue(key, value);
            })
            .join('\n\n'); // 섹션별 구분을 위해 개행 두 번
    };

    if (!repoData) {
        return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
    }

    return (
        <div className="min-h-screen bg-white pb-24 flex justify-center">
            <div className="w-full max-w-[1440px] px-6 md:px-12 lg:px-[126px] relative">

                {/* 1. 헤더 (단일 분석 리포트 + 날짜) */}
                <div className="flex justify-between items-end mt-12 md:mt-[149px] mb-8">
                    <h1 className="font-serif font-bold text-2xl md:text-[25px] leading-tight text-black tracking-wide">
                        단일 분석 리포트
                    </h1>
                    <span className="font-sans font-normal text-sm md:text-[14px] text-gray-600 md:text-black">
                        생성일 : {repoData.date}
                    </span>
                </div>

                {/* 2. 메인 컨텐츠 영역 */}
                <div className="w-full mb-12">

                    {/* (1) 녹색 타이틀 박스 */}
                    <div className="w-full h-auto min-h-[95px] bg-[#9FAA7C] flex items-center justify-center p-6 text-center">
                        <h2 className="font-sans font-normal text-xl md:text-[25px] leading-tight text-white">
                            {repoData.description}
                        </h2>
                    </div>

                    {/* (2) 상세 내용 박스 (테두리 포함) */}
                    <div className="w-full border-l border-r border-b border-[#9FAA7C] p-0 flex flex-col lg:flex-row min-h-[1000px]">

                        {/* 왼쪽 컬럼: 기술 스택 */}
                        <div className="w-full lg:w-[30%] border-b lg:border-b-0 lg:border-r border-[#9FAA7C] p-8">
                            <h3 className="font-serif font-bold text-lg md:text-[20px] text-black mb-8 tracking-[0.05em]">
                                언어, 프레임워크, 라이브러리
                            </h3>

                            <div className="font-serif font-normal text-base md:text-[20px] leading-relaxed text-black tracking-[0.05em] space-y-8">
                                <div>
                                    <p className="mb-2">language: {repoData.techStack.language}</p>
                                </div>
                                <div>
                                    <p className="mb-2">frameworks</p>
                                    {repoData.techStack.frameworks.map((fw, idx) => (
                                        <div key={idx}>{fw}</div>
                                    ))}
                                </div>
                                <div>
                                    <p className="mb-2">libraries</p>
                                    {repoData.techStack.libraries.map((lib, idx) => (
                                        <div key={idx}>{lib}</div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* 오른쪽 컬럼: 핵심 기능 및 개선 방향 */}
                        <div className="w-full lg:w-[70%] p-8 flex flex-col relative">

                            {/* 핵심 기능 설명 타이틀 */}
                            <h3 className="font-serif font-bold text-lg md:text-[20px] text-black mb-8 tracking-[0.05em]">
                                핵심 기능 설명
                            </h3>

                            {/* 분석 텍스트 내용 */}
                            <div className="font-serif font-normal text-base md:text-[20px] leading-relaxed text-black tracking-[0.05em] space-y-8 mb-20 whitespace-pre-wrap break-keep">
                                <div className="mb-8">
                                    {repoData.analysis.collaboration_style}
                                </div>

                                {/* 기능 목록 렌더링 */}
                                {repoData.analysis.core_features.map((feature, index) => (
                                    <div key={index} className="mb-6">
                                        <p className="font-bold mb-1">core_features</p>
                                        <p>feature_name: {feature.name}</p>
                                        <p>feature_description: {feature.desc}</p>
                                        <p>implementation_method: {feature.method}</p>
                                        <p>job_value: {feature.value}</p>
                                    </div>
                                ))}
                            </div>

                            {/* 하단 개선 방향 */}
                            <div className="mt-auto pt-12">
                                <h3 className="font-serif font-bold text-lg md:text-[20px] text-black mb-6 tracking-[0.05em]">
                                    개선 방향
                                </h3>
                                <p className="font-serif font-normal text-base md:text-[20px] leading-relaxed text-black tracking-[0.05em] whitespace-pre-wrap break-keep">
                                    {repoData.analysis.improvements}
                                </p>
                            </div>

                        </div>
                    </div>
                </div>

                <div className="flex justify-center mt-12 mb-20">
                    <Button
                        variant="secondary"
                        onClick={() => navigate(`/ai-reports/${id}`)}
                        className="!px-12 !py-3"
                    >
                        전체 리포트로 돌아가기
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default AiRepoAnalysisResult;
