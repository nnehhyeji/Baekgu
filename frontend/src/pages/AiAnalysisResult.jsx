import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import JobCard from '../components/features/jobs/JobCard';
import Button from '../components/common/Button';
import JobDetailModal from '../components/features/jobs/JobDetailModal';
import RepositoryCard from '../components/features/ai-analysis/RepositoryCard';
import AnalysisSection from '../components/features/ai-analysis/AnalysisSection';
import { getAiAnalysisDetail } from '../api/aiApi';

// 더미 데이터 (백엔드 API 미완성 부분 채용)
const MOCK_REPOS = [
    { id: 'mock1', name: 'Repository Info Missing', description: '레포지토리 정보를 불러올 수 없습니다 (API 미구현)' }
];
const MOCK_JOBS = [
    // 추천 공고 API 연결 전까지 비워두거나 더미 보여줌
];

const AiAnalysisResult = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedJob, setSelectedJob] = useState(null);

    useEffect(() => {
        const fetchReport = async () => {
            try {
                // 1. 리포트 본문(추천 이유) 조회
                const detailData = await getAiAnalysisDetail(id);
                // API Response: { message, data: { userIdentity: "..." } }

                // 2. 리포트 데이터 구성
                if (detailData?.data) {
                    setReport({
                        id: id,
                        // date, repos, recommendedJobs는 현재 API에서 주지 않음 -> 더미/공백 처리
                        date: new Date().toLocaleDateString().replace(/\./g, '').split(' ').join('.'), // 임시 오늘 날짜
                        repos: MOCK_REPOS,
                        reason: detailData.data.userIdentity || "분석 내용이 없습니다.",
                        recommendedJobs: MOCK_JOBS
                    });
                } else {
                    setReport(null); // 데이터 없음
                }
            } catch (error) {
                console.error("리포트 상세 조회 실패:", error);
                // setReport(null); // 에러 시 처리
                // 데모를 위해 더미라도 보여줄지, 에러 화면 보여줄지 결정 -> 에러 화면
            } finally {
                setLoading(false);
            }
        };

        if (id) {
            fetchReport();
        }
    }, [id]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-white">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mb-4"></div>
            </div>
        );
    }

    if (!report) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-white flex-col gap-4">
                <p>리포트를 찾을 수 없습니다.</p>
                <Button onClick={() => navigate('/ai-reports')}>목록으로</Button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white pb-24 flex justify-center">
            {/* 메인 컨테이너 (반응형: 모바일에서는 px-6, PC에서는 px-[126px]에 준하는 여백) */}
            <div className="w-full max-w-[1440px] px-6 md:px-12 lg:px-[126px] relative">

                {/* 1. 헤더 영역 */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end mt-12 md:mt-[149px] mb-8 gap-2">
                    <h1 className="font-serif font-bold text-2xl md:text-[25px] leading-tight text-black tracking-wide">
                        맞춤 공고 리포트
                    </h1>
                    <span className="font-sans font-normal text-sm md:text-[14px] text-gray-600 md:text-black">
                        생성일 : {report.date}
                    </span>
                </div>

                {/* 2. 레포지토리 카드 섹션 (반응형 그리드) */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                    {report.repos.map((repo) => (
                        <RepositoryCard
                            key={repo.id}
                            repo={repo}
                            onClick={() => navigate(`/ai-reports/${id}/repo/${repo.id}`)}
                        />
                    ))}
                </div>

                {/* 3. 추천 이유 섹션 */}
                <div className="mb-12">
                    <AnalysisSection title="추천 이유">
                        <p className="font-sans font-normal text-base md:text-[20px] leading-relaxed text-black tracking-[0.03em] break-keep">
                            {report.reason}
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
                        {/* 공고 리스트 (Grid) - 상단 여백 보정 필요 시 mt-2 등 추가 */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-2">
                            {report.recommendedJobs.slice(0, 3).map((job) => (
                                <JobCard
                                    key={job.id}
                                    job={job}
                                    onClick={() => setSelectedJob(job)}
                                />
                            ))}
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
