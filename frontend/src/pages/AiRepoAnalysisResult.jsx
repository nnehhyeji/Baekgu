import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Button from '../components/common/Button';
import { getSingleAnalysisDetail } from '../api/aiApi';
import AiAnalysisLoading from './AiAnalysisLoading';



const AiRepoAnalysisResult = () => {
    const { id, repoId } = useParams();
    const navigate = useNavigate();
    const [repoData, setRepoData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {


        const fetchRepoDetail = async () => {
            setLoading(true);
            try {
                const response = await getSingleAnalysisDetail(repoId);
                const data = response.data;

                if (data) {
                    const mappedData = {
                        id: data.id,
                        name: data.repo,
                        description: data.projectSubject,
                        date: new Date().toLocaleDateString('ko-KR').replace(/\. /g, '.').slice(0, -1),
                        techStack: {
                            language: data.language,
                            frameworks: Array.isArray(data.frameworks) ? data.frameworks : [],
                            libraries: []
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

    const formatCollaborationStyle = (styleObj) => {
        if (!styleObj) return '';
        if (typeof styleObj === 'string') return styleObj;

        const formatValue = (key, value) => {
            if (value === null || value === undefined) return '';

            if (typeof value === 'object') {
                return Object.entries(value)
                    .map(([subKey, subValue]) => formatValue(subKey, subValue))
                    .join('\n');
            }
            return `${key}: ${value}`;
        };

        return Object.entries(styleObj)
            .map(([key, value]) => {
                if (key === 'commit_message_quality' && typeof value === 'object') {
                    return `[${key}]\n${formatValue('', value).trim()}`;
                }
                return formatValue(key, value);
            })
            .filter(str => str.trim().length > 0)
            .join('\n\n');
    };

    if (loading) {
        return <AiAnalysisLoading />;
    }

    if (!repoData) {
        return (
            <div className="min-h-screen flex items-center justify-center flex-col gap-4">
                <p>데이터를 불러올 수 없습니다.</p>
                <Button onClick={() => navigate(`/ai-reports/${id}`)}>돌아가기</Button>
            </div>
        );
    }

    // 조건부 렌더링 검사
    const hasTechStack = repoData.techStack.language || (repoData.techStack.frameworks && repoData.techStack.frameworks.length > 0) || (repoData.techStack.libraries && repoData.techStack.libraries.length > 0);
    const hasFeatures = repoData.analysis.core_features && repoData.analysis.core_features.length > 0;
    const hasImprovements = repoData.analysis.improvements && repoData.analysis.improvements.trim().length > 0;
    const hasCollaboration = repoData.analysis.collaboration_style && repoData.analysis.collaboration_style.trim().length > 0;

    return (
        <div className="min-h-screen bg-white pb-24 flex justify-center">
            <div className="w-full max-w-[1440px] px-6 md:px-12 lg:px-[126px] relative">

                {/* 1. 헤더 */}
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
                            {repoData.description || repoData.name}
                        </h2>
                    </div>

                    {/* (2) 상세 내용 박스 (테두리 포함) */}
                    <div className="w-full border-l border-r border-b border-[#9FAA7C] p-0 flex flex-col lg:flex-row min-h-[1000px]">

                        {/* 왼쪽 컬럼: 기술 스택 */}
                        {/* 기술스택 정보가 없으면 이 컬럼을 비우거나 숨김 처리? -> 레이아웃 유지를 위해 빈 공간으로 둠 */}
                        <div className="w-full lg:w-[30%] border-b lg:border-b-0 lg:border-r border-[#9FAA7C] p-8">
                            <h3 className="font-serif font-bold text-lg md:text-[20px] text-black mb-8 tracking-[0.05em]">
                                언어, 프레임워크, 라이브러리
                            </h3>

                            {hasTechStack ? (
                                <div className="font-serif font-normal text-base md:text-[20px] leading-relaxed text-black tracking-[0.05em] space-y-8">
                                    {repoData.techStack.language && (
                                        <div>
                                            <p className="mb-2">language: {repoData.techStack.language}</p>
                                        </div>
                                    )}
                                    {repoData.techStack.frameworks && repoData.techStack.frameworks.length > 0 && (
                                        <div>
                                            <p className="mb-2">frameworks</p>
                                            {repoData.techStack.frameworks.map((fw, idx) => (
                                                <div key={idx}>{fw}</div>
                                            ))}
                                        </div>
                                    )}
                                    {repoData.techStack.libraries && repoData.techStack.libraries.length > 0 && (
                                        <div>
                                            <p className="mb-2">libraries</p>
                                            {repoData.techStack.libraries.map((lib, idx) => (
                                                <div key={idx}>{lib}</div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="text-gray-400 text-sm">기술 스택 정보가 없습니다.</div>
                            )}
                        </div>

                        {/* 오른쪽 컬럼: 핵심 기능 및 개선 방향 */}
                        <div className="w-full lg:w-[70%] p-8 flex flex-col relative">

                            {/* 핵심 기능 설명 타이틀 */}
                            <h3 className="font-serif font-bold text-lg md:text-[20px] text-black mb-8 tracking-[0.05em]">
                                핵심 기능 설명
                            </h3>

                            {/* 분석 텍스트 내용 */}
                            <div className="font-serif font-normal text-base md:text-[20px] leading-relaxed text-black tracking-[0.05em] space-y-8 mb-20 whitespace-pre-wrap break-keep">
                                {hasCollaboration && (
                                    <div className="mb-8">
                                        {repoData.analysis.collaboration_style}
                                    </div>
                                )}

                                {/* 기능 목록 렌더링 */}
                                {hasFeatures ? (
                                    repoData.analysis.core_features.map((feature, index) => (
                                        <div key={index} className="mb-6">
                                            <p className="font-bold mb-1">core_features</p>
                                            {feature.name && <p>feature_name: {feature.name}</p>}
                                            {feature.desc && <p>feature_description: {feature.desc}</p>}
                                            {feature.method && <p>implementation_method: {feature.method}</p>}
                                            {feature.value && <p>job_value: {feature.value}</p>}
                                        </div>
                                    ))
                                ) : (
                                    !hasCollaboration && <div className="text-gray-400 text-sm">핵심 기능 정보가 없습니다.</div>
                                )}
                            </div>

                            {/* 하단 개선 방향 */}
                            {hasImprovements && (
                                <div className="mt-auto pt-12">
                                    <h3 className="font-serif font-bold text-lg md:text-[20px] text-black mb-6 tracking-[0.05em]">
                                        개선 방향
                                    </h3>
                                    <p className="font-serif font-normal text-base md:text-[20px] leading-relaxed text-black tracking-[0.05em] whitespace-pre-wrap break-keep">
                                        {repoData.analysis.improvements}
                                    </p>
                                </div>
                            )}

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
