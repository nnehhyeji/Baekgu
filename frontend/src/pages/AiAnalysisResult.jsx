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
import RepoDetailPanel from '../components/features/ai-analysis/RepoDetailPanel';
import AnalysisSidebar from '../components/features/ai-analysis/AnalysisSidebar';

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
            document.body.classList.remove('light-navbar');
        };
    }, [id]);

    useEffect(() => {
        if (analysisStatus === 'PENDING' || analysisStatus === 'PROCESSING' || analysisStatus === 'FAILED') {
            document.body.classList.add('light-navbar');
        } else if (analysisStatus === 'COMPLETED') {
            document.body.classList.remove('light-navbar');
        }
    }, [analysisStatus]);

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
                image: job.companyImage || job.recruitImage,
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



    if (loading && !report && !analysisStatus) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-black">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#DBF06D] mb-4"></div>
            </div>
        );
    }

    if (analysisStatus === 'PENDING' || analysisStatus === 'PROCESSING') {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F5F5] gap-6">
                <AiAnalysisLoading />
                <div className="text-center">
                    <p className="text-xl font-bold mb-2 text-gray-800">AI가 맞춤 리포트를 분석 중입니다.</p>
                    <p className="text-gray-500">잠시만 기다려주세요... ({progress}%)</p>
                </div>
            </div>
        );
    }

    if (analysisStatus === 'FAILED') {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F5F5] gap-4 text-gray-800">
                <div className="text-red-500 text-6xl">⚠️</div>
                <h2 className="text-2xl font-bold">분석에 실패했습니다.</h2>
                <p className="text-gray-500">일시적인 오류일 수 있습니다. 잠시 후 다시 시도해주세요.</p>
                <div className="flex gap-4 mt-6">
                    <Button
                        onClick={() => window.location.reload()}
                        className="!min-w-[140px] !w-auto px-6 shadow-md whitespace-nowrap"
                    >
                        다시 시도
                    </Button>
                    <Button
                        variant="outline"
                        onClick={() => navigate('/ai-reports')}
                        className="!min-w-[140px] !w-auto px-6 shadow-md bg-white border-gray-200 whitespace-nowrap"
                    >
                        목록으로
                    </Button>
                </div>
            </div>
        );
    }

    if (!report && !loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#F5F5F5] flex-col gap-4 text-gray-800">
                <p>리포트를 불러올 수 없습니다.</p>
                <Button
                    onClick={() => navigate('/ai-reports')}
                    className="!min-w-[140px] !w-auto px-6 shadow-md"
                >
                    목록으로
                </Button>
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


                {/* Left Sidebar */}
                <div className="flex gap-5 flex-1 overflow-hidden mb-8">
                    {/* Left Sidebar */}
                    <AnalysisSidebar
                        user={user}
                        report={report}
                        navigate={navigate}
                        setSelectedJob={setSelectedJob}
                    />

                    {/* Right Main Content Panel */}
                    <RepoDetailPanel
                        repoDetail={repoDetail}
                        detailLoading={detailLoading}
                    />
                </div>
            </div>

            {selectedJob && (
                <JobDetailModal
                    job={selectedJob}
                    onClose={() => setSelectedJob(null)}
                />
            )}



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
