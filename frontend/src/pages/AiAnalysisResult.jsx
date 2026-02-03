import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import JobCard from '../components/features/jobs/JobCard';
import Button from '../components/common/Button';
import JobDetailModal from '../components/features/jobs/JobDetailModal';
import RepositoryCard from '../components/features/ai-analysis/RepositoryCard';
import AnalysisSection from '../components/features/ai-analysis/AnalysisSection';
import { getAiAnalysisDetail, getAiAnalysisSummaryList, getRecommendedJobs, getReportStatus } from '../api/aiApi';
import AiAnalysisLoading from './AiAnalysisLoading'; // 로딩 컴포넌트 재사용

// [테스트용] Mock Data
const MOCK_REPORT_DATA = {
    userIdentity: "백엔드 개발자로서의 강점이 돋보이는 프로젝트 경험을 보유하고 있습니다. 특히 Spring Boot와 JPA를 활용한 데이터 처리 능력이 우수하며, 문제 해결 과정에서의 논리적인 접근이 인상적입니다.",
};

const MOCK_REPOS = [
    { id: '1', repo: 'My-First-Project', projectSubject: 'TodoList API Server', owner: 'ssafy-user' },
    { id: '2', repo: 'Algorithm-Study', projectSubject: 'Algorithm Solving Archive', owner: 'ssafy-user' },
    { id: '3', repo: 'Baekgu-Project', projectSubject: 'Job Recommendation Service', owner: 'ssafy-user' }
];

const MOCK_JOBS = [
    { jobPostingId: 101, companyName: 'Naver', companyImage: 'https://recruit.navercorp.com/img/favicon/favicon-96x96.png', recruitTitle: '[신입] 백엔드 개발자 공채', jobTitle: 'Backend Developer', employmentType: 'DATE', employmentEndDate: '2025-12-31' },
    { jobPostingId: 102, companyName: 'Kakao', companyImage: 'https://t1.kakaocdn.net/kakaocorp/kakaocorp/admin/6562f7bc017800001.png', recruitTitle: '[경력] 서버 개발자 모집', jobTitle: 'Server Engineer', employmentType: 'ALWAYS', employmentEndDate: null },
    { jobPostingId: 103, companyName: 'Line', companyImage: 'https://careers.linecorp.com/assets/img/logo_line.png', recruitTitle: 'Global Messenger Platform Dev', jobTitle: 'Platform Engineer', employmentType: 'DATE', employmentEndDate: '2025-06-30' }
];

const AiAnalysisResult = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true); // 초기 로딩
    const [analysisStatus, setAnalysisStatus] = useState(null);
    const [progress, setProgress] = useState(0);
    const [selectedJob, setSelectedJob] = useState(null);

    // 폴링을 위한 Ref
    const pollingInterval = useRef(null);

    // 0. [테스트 모드]
    useEffect(() => {
        if (id === 'test') {
            const mappedReport = {
                id: 'test',
                date: new Date().toLocaleDateString().replace(/\./g, '').split(' ').join('.'),
                repos: MOCK_REPOS.map(item => ({
                    id: item.id,
                    name: item.repo,
                    description: item.projectSubject,
                    owner: item.owner
                })),
                reason: MOCK_REPORT_DATA.userIdentity,
                recommendedJobs: MOCK_JOBS.map(job => ({
                    id: job.jobPostingId,
                    company: job.companyName,
                    image: job.companyImage,
                    title: job.recruitTitle,
                    jobTitle: job.jobTitle,
                    tags: [
                        job.employmentType === 'DATE' ? `~${new Date(job.employmentEndDate).toLocaleDateString()}` : '상시',
                        job.recruitTitle.includes('신입') ? '신입' : '경력'
                    ],
                }))
            };
            setReport(mappedReport);
            setLoading(false);
            setAnalysisStatus('COMPLETED');
            return;
        }
    }, [id]);

    // 1. 상태 확인 및 폴링 로직
    useEffect(() => {
        if (id === 'test') return; // 테스트 모드면 폴링 건너뛰기

        let isMounted = true;

        const checkStatus = async () => {
            try {
                const statusRes = await getReportStatus(id);
                // API Response: { data: { buildStatus: "PROCESSING", progress: 45, ... } }

                if (!statusRes?.data) return;

                const { buildStatus, progress: currentProgress } = statusRes.data;

                if (isMounted) {
                    setAnalysisStatus(buildStatus);
                    setProgress(currentProgress);
                }

                if (buildStatus === 'COMPLETED') {
                    // 완료됨 -> 데이터 로딩 시작
                    clearInterval(pollingInterval.current);
                    fetchReportData();
                } else if (buildStatus === 'FAILED') {
                    // 실패함 -> 폴링 중단 및 에러 처리
                    clearInterval(pollingInterval.current);
                    setLoading(false);
                } else {
                    // PENDING or PROCESSING -> 계속 폴링
                    setLoading(false); // 초기 로딩 해제하고 진행 화면으로
                }
            } catch (error) {
                console.error("리포트 상태 조회 실패:", error);
                // 에러 발생 시 폴링 중단 여부 고민 필요 (우선 중단)
                clearInterval(pollingInterval.current);
                setLoading(false);
                setAnalysisStatus('FAILED');
            }
        };

        // 초기 실행
        checkStatus();

        // 60초마다 폴링 (분석 소요 시간 고려)
        pollingInterval.current = setInterval(checkStatus, 60000);

        return () => {
            isMounted = false;
            if (pollingInterval.current) clearInterval(pollingInterval.current);
        };
    }, [id]);

    // 2. 데이터 조회 로직 (COMPLETED 상태일 때 호출)
    const fetchReportData = async () => {
        setLoading(true);
        try {
            // 3가지 API 병렬 호출
            const [detailRes, summaryRes, jobsRes] = await Promise.allSettled([
                getAiAnalysisDetail(id),
                getAiAnalysisSummaryList(id),
                getRecommendedJobs()
            ]);

            // 1. 리포트 본문 (추천 이유)
            const reason = detailRes.status === 'fulfilled' && detailRes.value?.data?.userIdentity
                ? detailRes.value.data.userIdentity
                : "분석 내용이 없습니다.";

            // 2. 레포지토리 정보 (단일 분석 요약)
            const repos = summaryRes.status === 'fulfilled' && summaryRes.value?.data?.singleAnalysisSummaryList
                ? summaryRes.value.data.singleAnalysisSummaryList.map(item => ({
                    id: item.id,
                    name: item.repo,
                    description: item.projectSubject,
                    owner: item.owner
                }))
                : [];

            // 3. 추천 공고
            const recommendedJobs = jobsRes.status === 'fulfilled' && jobsRes.value?.data?.bookmarks
                ? jobsRes.value.data.bookmarks.map(job => ({
                    id: job.jobPostingId,
                    company: job.companyName,
                    image: job.companyImage,
                    title: job.recruitTitle,
                    jobTitle: job.jobTitle,
                    tags: [
                        job.employmentType === 'DATE' ? `~${new Date(job.employmentEndDate).toLocaleDateString()}` : '상시',
                        job.recruitTitle.includes('신입') ? '신입' : '경력' // 간단한 태그 예시
                    ],
                }))
                : [];

            setReport({
                id: id,
                date: new Date().toLocaleDateString().replace(/\./g, '').split(' ').join('.'),
                repos: repos,
                reason: reason,
                recommendedJobs: recommendedJobs
            });

        } catch (error) {
            console.error("리포트 데이터 조회 실패:", error);
        } finally {
            setLoading(false);
        }
    };

    // 3. 렌더링 분기
    // 3-1. 초기 로딩 (상태 확인 중)
    if (loading && !report && !analysisStatus) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-white">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mb-4"></div>
            </div>
        );
    }

    // 3-2. 분석 진행 중 (PENDING / PROCESSING)
    if (analysisStatus === 'PENDING' || analysisStatus === 'PROCESSING') {
        // AiAnalysisLoading 컴포넌트가 있다면 활용, 없다면 간단한 UI
        // props로 메시지 전달이 가능하다고 가정하거나 커스텀 UI
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-white gap-6">
                <AiAnalysisLoading />
                <div className="text-center">
                    <p className="text-xl font-bold mb-2">AI가 맞춤 리포트를 분석 중입니다.</p>
                    <p className="text-gray-500">잠시만 기다려주세요... ({progress}%)</p>
                </div>
            </div>
        );
    }

    // 3-3. 분석 실패
    if (analysisStatus === 'FAILED') {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-white gap-4">
                <div className="text-red-500 text-6xl">⚠️</div>
                <h2 className="text-2xl font-bold">분석에 실패했습니다.</h2>
                <p className="text-gray-600">일시적인 오류일 수 있습니다. 잠시 후 다시 시도해주세요.</p>
                <div className="flex gap-4 mt-4">
                    <Button onClick={() => window.location.reload()}>다시 시도</Button>
                    <Button variant="secondary" onClick={() => navigate('/ai-reports')}>목록으로</Button>
                </div>
            </div>
        );
    }

    // 3-4. 결과 데이터 없음 (COMPLETED인데 데이터 로드 실패 등)
    if (!report && !loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-white flex-col gap-4">
                <p>리포트를 불러올 수 없습니다.</p>
                <Button onClick={() => navigate('/ai-reports')}>목록으로</Button>
            </div>
        );
    }

    // 3-5. 분석 완료 및 데이터 로드 성공 (기존 UI 유지)
    return (
        <div className="min-h-screen bg-white pb-24 flex justify-center">
            {/* 메인 컨테이너 */}
            <div className="w-full max-w-[1440px] px-6 md:px-12 lg:px-[126px] relative">

                {/* 1. 헤더 영역 */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end mt-12 md:mt-[149px] mb-8 gap-2">
                    <h1 className="font-serif font-bold text-2xl md:text-[25px] leading-tight text-black tracking-wide">
                        맞춤 공고 리포트
                    </h1>
                    <span className="font-sans font-normal text-sm md:text-[14px] text-gray-600 md:text-black">
                        생성일 : {report?.date}
                    </span>
                </div>

                {/* 2. 레포지토리 카드 섹션 */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                    {report?.repos.length > 0 ? (
                        report.repos.map((repo) => (
                            <RepositoryCard
                                key={repo.id}
                                repo={repo}
                                onClick={() => navigate(`/ai-reports/${id}/repo/${repo.id}`)}
                            />
                        ))
                    ) : (
                        <div className="col-span-3 text-center text-gray-400 py-10">
                            분석된 레포지토리가 없습니다.
                        </div>
                    )}
                </div>

                {/* 3. 추천 이유 섹션 */}
                <div className="mb-12">
                    <AnalysisSection title="추천 이유">
                        <p className="font-sans font-normal text-base md:text-[20px] leading-relaxed text-black tracking-[0.03em] break-keep">
                            {report?.reason}
                        </p>
                    </AnalysisSection>
                </div>

                {/* 4. 채용 공고 추천 섹션 */}
                <div className="">
                    <AnalysisSection
                        title="채용 공고 추천"
                        className="min-h-[504px]"
                        rightElement={
                            <button
                                onClick={() => navigate(`/job-postings?sort=recommendation`)}
                                className="text-gray-500 hover:text-black hover:underline text-sm font-medium flex items-center gap-1"
                            >
                                더보기
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                                </svg>
                            </button>
                        }
                    >
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-2">
                            {report?.recommendedJobs.length > 0 ? (
                                report.recommendedJobs.slice(0, 3).map((job) => (
                                    <JobCard
                                        key={job.id}
                                        job={job}
                                        onClick={() => setSelectedJob(job)}
                                    />
                                ))
                            ) : (
                                <div className="col-span-3 text-center text-gray-400 py-10">
                                    추천 공고가 없습니다.
                                </div>
                            )}
                        </div>
                    </AnalysisSection>
                </div>

                {/* 하단 버튼 */}
                <div className="flex justify-center mt-12 mb-20">
                    <Button
                        variant="secondary"
                        onClick={() => navigate('/ai-reports')}
                        className="!px-12 !py-3"
                    >
                        목록으로 돌아가기
                    </Button>
                </div>

                {/* 공고 상세 모달 */}
                {selectedJob && (
                    <JobDetailModal
                        job={selectedJob}
                        onClose={() => setSelectedJob(null)}
                    />
                )}

            </div>
        </div>
    );
};

export default AiAnalysisResult;
