import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Dog, ChevronLeft } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import JobCard from '../components/features/jobs/JobCard';
import Button from '../components/common/Button';
import JobDetailModal from '../components/features/jobs/JobDetailModal';
import RepositoryCard from '../components/features/ai-analysis/RepositoryCard';
import AnalysisSection from '../components/features/ai-analysis/AnalysisSection';
import { getAiAnalysisDetail, getAiAnalysisSummaryList, getCustomRecommendedJobs, getReportStatus, getSingleAnalysisDetail } from '../api/aiApi';
import AiAnalysisLoading from './AiAnalysisLoading';
import { convertCompanyType, convertCareerType } from '../utils/jobUtils';

const AiAnalysisResult = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuthStore();
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [analysisStatus, setAnalysisStatus] = useState(null);
    const [progress, setProgress] = useState(0);
    const [selectedJob, setSelectedJob] = useState(null);

    // New states for guide-style layout
    const [selectedRepoId, setSelectedRepoId] = useState(null);
    const [repoDetail, setRepoDetail] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);

    const pollingInterval = useRef(null);

    useEffect(() => {
        let isMounted = true;
        const checkStatus = async () => {
            try {
                const statusRes = await getReportStatus(id);
                if (!statusRes?.data) return;
                const { buildStatus, progress: currentProgress } = statusRes.data;
                if (isMounted) {
                    setAnalysisStatus(buildStatus);
                    setProgress(currentProgress);
                }
                if (buildStatus === 'COMPLETED') {
                    clearInterval(pollingInterval.current);
                    fetchReportData();
                } else if (buildStatus === 'FAILED') {
                    clearInterval(pollingInterval.current);
                    setLoading(false);
                } else {
                    setLoading(false);
                }
            } catch (error) {
                console.error("리포트 상태 조회 실패:", error);
                clearInterval(pollingInterval.current);
                setLoading(false);
                setAnalysisStatus('FAILED');
            }
        };
        checkStatus();
        pollingInterval.current = setInterval(checkStatus, 30000);
        return () => {
            isMounted = false;
            if (pollingInterval.current) clearInterval(pollingInterval.current);
        };
    }, [id]);

    const fetchReportData = async () => {
        setLoading(true);
        try {
            const [detailRes, summaryRes, jobsRes] = await Promise.allSettled([
                getAiAnalysisDetail(id),
                getAiAnalysisSummaryList(id),
                getCustomRecommendedJobs(id)
            ]);

            const summaryList = summaryRes.status === 'fulfilled' && summaryRes.value
                ? (summaryRes.value.data?.singleAnalysisSummaryList || summaryRes.value.singleAnalysisSummaryList || [])
                : [];

            const repos = summaryList.map(item => ({
                id: item.id,
                name: item.repo || item.name,
                description: item.projectSubject,
                owner: item.owner
            }));

            let jobsData = [];
            if (jobsRes.status === 'fulfilled' && jobsRes.value) {
                const resBody = jobsRes.value.data || jobsRes.value;
                jobsData = resBody.jobPostings || resBody.bookmarks || resBody.bookmarkResponseDtoList || resBody;
                if (!Array.isArray(jobsData)) {
                    jobsData = resBody.data ? resBody.data : (Array.isArray(resBody) ? resBody : []);
                }
            }

            const recommendedJobs = jobsData.map(job => ({
                id: job.jobPostingId || job.postingId,
                company: job.companyName,
                image: job.recruitImage || job.companyImage,
                title: job.recruitTitle,
                jobTitle: job.jobTitle,
                tags: [
                    convertCompanyType(job.companyType),
                    convertCareerType(job.careerType)
                ].filter(Boolean),
            }));

            const resultData = detailRes.status === 'fulfilled' && detailRes.value ? (detailRes.value.data || detailRes.value) : null;

            // location.state에서 전달받은 reportTitle을 우선 사용, 없으면 API 응답 또는 기본값 사용
            const finalReportName = location.state?.reportTitle
                || resultData?.data?.customUserReportName
                || resultData?.customUserReportName
                || "맞춤 공고 리포트";

            setReport({
                id: id,
                name: finalReportName,
                date: resultData?.createdAt || resultData?.data?.createdAt ? (resultData.createdAt || resultData.data.createdAt).replace('T', ' ').split('.')[0].replace(/-/g, '.') : "생성일 정보 없음",
                repos: repos,
                reason: resultData?.userIdentity || resultData?.data?.userIdentity || "분석 내용이 없습니다.",
                recommendedJobs: recommendedJobs
            });

            // Set initial selected repo
            if (repos.length > 0) {
                // Use the string version to be safe with useParams and button comparison
                setSelectedRepoId(String(repos[0].id));
            }

        } catch (error) {
            console.error("리포트 데이터 조회 실패:", error);
        } finally {
            setLoading(false);
        }
    };

    // Fetch repository detail when selectedRepoId changes
    useEffect(() => {
        if (!selectedRepoId) return;

        const fetchRepoDetail = async () => {
            setDetailLoading(true);
            try {
                const response = await getSingleAnalysisDetail(selectedRepoId);
                // Robustly handle both wrapped { data: { ... } } and direct { ... } responses
                const data = response?.data || response;

                if (data) {
                    setRepoDetail({
                        id: data.id,
                        name: data.repo || data.name || data.repoName || '분석된 프로젝트',
                        description: data.projectSubject || data.description,
                        language: data.language,
                        frameworks: Array.isArray(data.frameworks) ? data.frameworks : [],
                        collaboration_style: data.collaborationStyle || data.collaboration_style,
                        core_features: data.coreFeatures?.coreFeatureList || data.core_features || [],
                        improvements: data.improvementSuggestions || data.improvements
                    });
                }
            } catch (error) {
                console.error("단일 분석 상세 조회 실패:", error);
            } finally {
                setDetailLoading(false);
            }
        };

        fetchRepoDetail();
    }, [selectedRepoId]);

    const getTechBadgeUrl = (tech) => {
        if (!tech) return '';
        const lowerTech = tech.toLowerCase();

        // Common technology mappings to match colors/icons
        const mappings = {
            python: { color: '3776AB', logo: 'python' },
            javascript: { color: 'F7DF1E', logo: 'javascript' },
            react: { color: '61DAFB', logo: 'react' },
            nodejs: { color: '339933', logo: 'node.js' },
            node: { color: '339933', logo: 'node.js' },
            django: { color: '092E20', logo: 'django' },
            mongodb: { color: '47A248', logo: 'mongodb' },
            git: { color: 'F05032', logo: 'git' },
            java: { color: '007396', logo: 'openjdk' },
            spring: { color: '6DB33F', logo: 'spring' },
            springboot: { color: '6DB33F', logo: 'springboot' },
            mysql: { color: '4479A1', logo: 'mysql' },
            docker: { color: '2496ED', logo: 'docker' },
            html: { color: 'E34F26', logo: 'html5' },
            css: { color: '1572B6', logo: 'css3' },
            typescript: { color: '3178C6', logo: 'typescript' },
            vue: { color: '4FC08D', logo: 'vuedotjs' },
            aws: { color: '232F3E', logo: 'amazonwebservices' },
            github: { color: '181717', logo: 'github' }
        };

        const config = mappings[lowerTech] || { color: 'informational', logo: lowerTech };
        return `https://img.shields.io/badge/${encodeURIComponent(tech)}-${config.color}?style=flat-square&logo=${config.logo}&logoColor=white`;
    };

    // Helper to parse collaboration style data
    const getCollaborationData = (style) => {
        if (!style) return null;

        let data = {};
        if (typeof style === 'object') {
            data = style;
        } else {
            try {
                data = JSON.parse(style);
            } catch (e) {
                // Regex handles the "pseudo-JSON" string format if necessary
                const typeMatch = style.match(/collaboration_type:\s*([^\[\n,]+)/);
                const readabilityMatch = style.match(/readability:\s*([^,\n]+)/);
                const conventionMatch = style.match(/convention_usage:\s*([^,\n]+)/);

                return {
                    type: typeMatch?.[1]?.trim() || '정보 없음',
                    readability: readabilityMatch?.[1]?.trim() || '정보 없음',
                    convention: conventionMatch?.[1]?.trim() || '정보 없음'
                };
            }
        }

        return {
            type: data.collaboration_type || data.collaborationType || '정보 없음',
            readability: data.readability || data.commit_message_quality?.readability || '정보 없음',
            convention: data.convention_usage || data.commit_message_quality?.convention_usage || data.convention || '정보 없음'
        };
    };

    if (loading && !report && !analysisStatus) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-black">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#DBF06D] mb-4"></div>
            </div>
        );
    }

    if (analysisStatus === 'PENDING' || analysisStatus === 'PROCESSING') {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-black gap-6">
                <AiAnalysisLoading />
                <div className="text-center">
                    <p className="text-xl font-bold mb-2 text-white">AI가 맞춤 리포트를 분석 중입니다.</p>
                    <p className="text-gray-400">잠시만 기다려주세요... ({progress}%)</p>
                </div>
            </div>
        );
    }

    if (analysisStatus === 'FAILED') {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-black gap-4 text-white">
                <div className="text-red-500 text-6xl">⚠️</div>
                <h2 className="text-2xl font-bold">분석에 실패했습니다.</h2>
                <p className="text-gray-400">일시적인 오류일 수 있습니다. 잠시 후 다시 시도해주세요.</p>
                <div className="flex gap-4 mt-4">
                    <Button onClick={() => window.location.reload()}>다시 시도</Button>
                    <Button variant="secondary" onClick={() => navigate('/ai-reports')}>목록으로</Button>
                </div>
            </div>
        );
    }

    if (!report && !loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-black flex-col gap-4 text-white">
                <p>리포트를 불러올 수 없습니다.</p>
                <Button onClick={() => navigate('/ai-reports')}>목록으로</Button>
            </div>
        );
    }

    return (
        <div className="h-screen bg-black text-white flex flex-col overflow-hidden">
            <div className="max-w-[1000px] w-full mx-auto px-5 pt-8 flex-1 flex flex-col overflow-hidden">
                <div className="flex items-center gap-3 mb-6">
                    {/* 뒤로 가기 버튼 */}
                    <button
                        onClick={() => navigate('/ai-reports')}
                        /* flex와 items-center를 넣어 아이콘이 버튼 정중앙에 오도록 강제 */
                        className="flex items-center justify-center p-1 -ml-2 hover:bg-white/10 rounded-full transition-colors group"
                        aria-label="목록으로 돌아가기"
                    >
                        <ChevronLeft
                            size={32}
                            /* 아이콘이 미묘하게 위로 떠 보인다면 아래의 translate-y로 조정하세요 */
                            className="text-white group-hover:text-gray-300 transition-colors transform translate-y-[0.5px]"
                        />
                    </button>

                    {/* 타이틀 */}
                    <h1 className="text-2xl font-bold leading-none mt-[3px]">AI 분석 종합 리포트</h1>
                </div>

                <div className="flex gap-5 mb-5 overflow-x-auto pb-2 scrollbar-hide items-center">
                    {/* 1. 리포트 이름 박스 */}
                    <div className="w-[280px] shrink-0 bg-white text-black px-5 py-3 rounded-md text-base font-bold flex items-center justify-center">
                        {report?.name}
                    </div>

                    {/* 2. 프로젝트 상세 분석 박스 */}
                    <div className="bg-[#DBF06D] text-black px-6 py-3 rounded-md text-base font-bold w-[475px] flex items-center justify-center shrink-0">
                        <span className="truncate">{repoDetail?.name || '프로젝트 상세 분석'}</span>
                    </div>

                    {/* 3. 숫자 버튼 (1, 2, 3) */}
                    <div className="flex gap-2.5 ml-auto">
                        {[0, 1, 2].map((idx) => {
                            const r = report?.repos[idx];
                            if (r) {
                                return (
                                    <div
                                        key={r.id}
                                        className={`repo-btn w-12 h-12 rounded-md flex items-center justify-center text-lg font-bold cursor-pointer transition-colors ${String(selectedRepoId) === String(r.id) ? 'bg-[#DBF06D] text-black' : 'bg-white text-black hover:bg-gray-200'
                                            }`}
                                        onClick={() => setSelectedRepoId(String(r.id))}
                                    >
                                        {idx + 1}
                                    </div>
                                );
                            } else {
                                return (
                                    <div
                                        key={`placeholder-${idx}`}
                                        className="repo-btn w-12 h-12 bg-white/20 text-white/40 rounded-md flex items-center justify-center text-lg font-bold cursor-not-allowed"
                                    >
                                        {idx + 1}
                                    </div>
                                );
                            }
                        })}
                    </div>

                </div>

                <div className="flex gap-5 flex-1 overflow-hidden mb-8">
                    {/* Left Sidebar */}
                    <div className="w-[280px] shrink-0 flex flex-col gap-4 h-full overflow-hidden">
                        {/* 프로필 요약 - 상단에서 시작하여 남는 공간 모두 차지 */}
                        <div className="bg-[#FFF6B1] rounded-md p-4 text-black flex-1 min-h-0 flex flex-col">
                            <div className="text-[15px] font-bold mb-2.5 text-black shrink-0">🌱 {user?.nickname || '사용자'}님의 전체 리포트 요약</div>
                            <div className="flex-1 overflow-y-auto yellow-card-scrollbar pr-1 text-[13px] leading-relaxed">
                                {report?.reason}
                            </div>
                        </div>

                        {/* 채용 공고 추천 - 항상 하단 위치 */}
                        <div className="bg-white rounded-md p-4 text-black shrink-0">
                            <div className="flex items-center justify-between mb-2.5">
                                <div className="text-[15px] font-bold text-black">🚀 지금 FIT한 공고 추천</div>
                                <button
                                    onClick={() => navigate('/job-postings?sort=recommendation')}
                                    className="text-[10px] text-gray-600 hover:text-black transition-colors"
                                >
                                    더보기 →
                                </button>
                            </div>
                            {report?.recommendedJobs.slice(0, 3).map((job, i) => (
                                <div
                                    key={job.id}
                                    className={`py-3 ${i < 2 ? 'border-b border-gray-200' : ''} cursor-pointer hover:bg-gray-50 transition-colors`}
                                    onClick={() => setSelectedJob(job)}
                                >
                                    <div className="text-sm font-bold text-black truncate">{job.company}</div>
                                    <div className="text-xs text-gray-600 mt-1 truncate">{job.title}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Right Main Content */}
                    <div className="flex-1 flex flex-col gap-4 min-w-0 overflow-y-auto pr-2 premium-scrollbar">
                        {detailLoading ? (
                            <div className="flex-1 bg-white/5 rounded-md flex items-center justify-center min-h-[500px]">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#DBF06D]"></div>
                            </div>
                        ) : (
                            <>
                                <div className="flex gap-4">
                                    <div className="flex-1 bg-white rounded-md p-4 text-black">
                                        <div className="text-[15px] font-bold mb-2.5">📫 {repoDetail?.name} 한줄 요약</div>
                                        <div className="text-[13px] leading-relaxed">
                                            {repoDetail?.description || '설명이 없습니다.'}
                                        </div>
                                    </div>

                                    <div className="flex-1 bg-white rounded-md p-4 text-black">
                                        <div className="text-[15px] font-bold mb-2.5">🛠️ Tech Stack</div>
                                        <div className="flex flex-wrap gap-1.5 mt-2.5">
                                            {repoDetail?.language && (
                                                <img
                                                    src={getTechBadgeUrl(repoDetail.language)}
                                                    alt={repoDetail.language}
                                                    className="h-[20px]"
                                                />
                                            )}
                                            {repoDetail?.frameworks?.map((fw, i) => (
                                                <img
                                                    key={i}
                                                    src={getTechBadgeUrl(fw)}
                                                    alt={fw}
                                                    className="h-[20px]"
                                                />
                                            ))}
                                            {!repoDetail?.language && !repoDetail?.frameworks?.length && (
                                                <div className="text-xs text-gray-400">기술 스택 정보가 없습니다.</div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-white rounded-md p-5 text-black h-fit">
                                    <div className="text-[15px] font-bold mb-3">💡 핵심 기능 설명</div>
                                    <div className="text-[13px] leading-relaxed space-y-4">
                                        {repoDetail?.core_features.length > 0 ? (
                                            repoDetail.core_features.map((feature, idx) => (
                                                <div key={idx} className={idx !== 0 ? 'mt-6' : ''}>
                                                    <div className="font-bold text-[14px] mb-2 text-black">
                                                        <strong>주요 기능 {idx + 1}</strong>
                                                    </div>
                                                    <div className="space-y-1.5 text-[13px] text-gray-700">
                                                        <div className="flex gap-1.5">
                                                            <span className="shrink-0 font-bold">• 기능명:</span>
                                                            <span className="flex-1">{feature.featureName}</span>
                                                        </div>
                                                        <div className="flex gap-1.5">
                                                            <span className="shrink-0 font-bold">• 기능 설명:</span>
                                                            <span className="flex-1">{feature.featureDescription}</span>
                                                        </div>
                                                        <div className="flex gap-1.5">
                                                            <span className="shrink-0 font-bold">• 구현 방법:</span>
                                                            <span className="flex-1">{feature.implementationMethod}</span>
                                                        </div>
                                                        <div className="flex gap-1.5">
                                                            <span className="shrink-0 font-bold">• 직무 가치:</span>
                                                            <span className="flex-1">{feature.jobValue}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="text-gray-400">데이터가 없습니다.</div>
                                        )}
                                    </div>
                                </div>

                                <div className="bg-white rounded-md p-4 text-black">
                                    <div className="text-[15px] font-bold mb-2.5">
                                        👨🏻‍💻 협업 스타일 : {getCollaborationData(repoDetail?.collaboration_style)?.type}
                                    </div>
                                    <div className="text-[13px] leading-relaxed space-y-1.5 text-gray-700">
                                        {repoDetail?.collaboration_style ? (
                                            <>
                                                <div className="flex gap-1.5">
                                                    <span className="shrink-0 font-bold">• 가독성:</span>
                                                    <span className="flex-1">{getCollaborationData(repoDetail.collaboration_style).readability}</span>
                                                </div>
                                                <div className="flex gap-1.5">
                                                    <span className="shrink-0 font-bold">• 컨벤션 준수 여부:</span>
                                                    <span className="flex-1">{getCollaborationData(repoDetail.collaboration_style).convention}</span>
                                                </div>
                                            </>
                                        ) : (
                                            <div className="text-gray-400">데이터가 없습니다.</div>
                                        )}
                                    </div>
                                </div>

                                <div className="bg-white rounded-md p-4 text-black">
                                    <div className="text-[15px] font-bold mb-2.5">📊 개선 방향</div>
                                    <div className="text-[13px] leading-relaxed whitespace-pre-wrap">
                                        {Array.isArray(repoDetail?.improvements)
                                            ? repoDetail.improvements.map((imp, i) => `• ${imp}`).join('\n')
                                            : repoDetail?.improvements || '요청된 개선 사항이 없습니다.'}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {selectedJob && (
                <JobDetailModal
                    job={selectedJob}
                    onClose={() => setSelectedJob(null)}
                />
            )}

            {/* 1. 애니메이션 및 말풍선 스타일 */}
            <style>
                {`
                @keyframes float {
                    0% { transform: translateY(0px) translateX(25%); }
                    50% { transform: translateY(-15px) translateX(25%); }
                    100% { transform: translateY(0px) translateX(25%); }
                }
                .animate-float {
                    animation: float 3s ease-in-out infinite;
                }
                `}
            </style>

            {/* Floating Guide Button Wrapper */}
            <div className="fixed bottom-8 left-1/2 -translate-x-1/2 w-full max-w-[1000px] pointer-events-none z-50">
                <div className="flex justify-end items-end relative h-0">
                    <div
                        className="group pointer-events-auto cursor-pointer absolute right-0 animate-float"
                        onClick={() => navigate('/ai-reports/guide')}
                    >
                        {/* 말풍선 */}
                        <div className="absolute bottom-full mb-6 right-0 w-max opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
                            <div className="bg-gray-100 text-black px-5 py-3 rounded-2xl shadow-2xl border border-gray-100 relative">
                                <p className="text-sm font-bold whitespace-pre-line leading-relaxed text-center">
                                    AI 분석 종합이 어렵다구요?<br />
                                    <span className="text-[#5865F2]">저를 클릭해서</span> 가이드를 확인해보세요!
                                </p>
                                <div className="absolute -bottom-1.5 right-8 w-3 h-3 bg-gray-100 border-r border-b border-gray-100 rotate-45"></div>
                            </div>
                        </div>

                        {/* 🐕 기존 Dog 컴포넌트 사용 */}
                        <div className="transition-transform duration-300 group-hover:scale-110 active:scale-95 bg-white p-3 rounded-full shadow-lg border border-gray-100">
                            <Dog
                                size={40}
                                className="text-gray-800"
                                strokeWidth={1.5}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AiAnalysisResult;
