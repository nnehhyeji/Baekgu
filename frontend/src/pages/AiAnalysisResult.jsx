import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import JobCard from '../components/features/jobs/JobCard';
import Button from '../components/common/Button';
import JobDetailModal from '../components/features/jobs/JobDetailModal';

// 더미 데이터 (디자인 시안 내용 반영)
const MOCK_REPORT = {
    id: 1,
    date: '2025.01.29',
    repos: [
        {
            id: 'A',
            name: 'A repository',
            description: '회원의 재무 관리 및 목표 저축을 지원하는 서비스'
        },
        {
            id: 'B',
            name: 'B repository',
            description: '학습자의 학업 성취도 관리 및 개인별 맞춤형 학습 목표 달성을 지원하는 서비스'
        },
        {
            id: 'C',
            name: 'C repository',
            description: '숙박 시설의 운영 자산 관리 및 객실 점유율 최적화를 지원하는 서비스'
        }
    ],
    reason: '해당 개발자는 Spring Boot와 Spring Data JPA를 활용하여 회원의 재무 관리 및 목표 저축 서비스 개발에 참여했습니다. RESTful API 설계 및 구현, 데이터베이스 연동을 통한 비즈니스 로직 구현, 트랜잭션 관리에 대한 기본적인 이해를 갖추고 있으며, 코드 가독성 및 재사용성 향상을 위한 개선점에 대한 인식을 보여줍니다. 명확한 커밋 메시지 작성 시도를 통해 협업을 위한 기본 소통 방식을 이해하고 있으나, 일관성 있는 개발 프로세스 구축을 위한 추가적인 경험이 요구됩니다.',
    recommendedJobs: [
        {
            id: 1,
            company: '빗썸',
            companyName: '빗썸',
            title: '백엔드 개발자',
            image: 'https://placehold.co/400x300/orange/white?text=Bithumb',
            tags: ['서울 강남구', '경력'],
            startDate: '2025-01-20T09:00:00',
            endDate: '2025-02-28T18:00:00',
            viewCount: 1234,
            bookmarkCount: 56,
        },
        {
            id: 2,
            company: '룩핀',
            companyName: '룩핀',
            title: '백엔드 개발자',
            image: 'https://placehold.co/400x300/blue/white?text=LOOKPIN',
            tags: ['서울 강남구', '신입'],
            startDate: '2025-01-25T09:00:00',
            endDate: '2025-02-15T18:00:00',
            viewCount: 890,
            bookmarkCount: 32,
        },
        {
            id: 3,
            company: '무신사페이먼츠',
            companyName: '무신사페이먼츠',
            title: 'DevOps Engineer',
            image: 'https://placehold.co/400x300/black/white?text=Musinsa',
            tags: ['서울 성동구', '경력'],
            startDate: '2025-01-10T09:00:00',
            endDate: '2025-02-10T18:00:00',
            viewCount: 2341,
            bookmarkCount: 89,
        },
    ]
};

const AiAnalysisResult = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedJob, setSelectedJob] = useState(null);

    useEffect(() => {
        // 실제로는 API 호출이 들어갈 곳
        const timer = setTimeout(() => {
            setReport(MOCK_REPORT);
            setLoading(false);
        }, 500);

        return () => clearTimeout(timer);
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
            <div className="min-h-screen flex items-center justify-center bg-white">
                <p>리포트를 찾을 수 없습니다.</p>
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
                        <div
                            key={repo.id}
                            onClick={() => navigate(`/ai-reports/${id}/repo/${repo.id}`)}
                            className="w-full aspect-[391/204] min-h-[204px] bg-[#9FAA7C] p-6 lg:p-8 flex flex-col items-center justify-start cursor-pointer hover:opacity-90 transition-opacity"
                        >
                            {/* 레포지토리 이름 */}
                            <h3 className="font-sans font-normal text-lg md:text-[18px] leading-snug text-white mb-4 text-center">
                                {repo.name}
                            </h3>
                            {/* 설명 */}
                            <p className="font-sans font-normal text-base md:text-[20px] leading-snug text-white text-center break-keep">
                                {repo.description}
                            </p>
                        </div>
                    ))}
                </div>

                {/* 3. 추천 이유 섹션 */}
                <div className="mb-12">
                    <div className="w-full border border-[#7A7777] p-6 md:p-8 relative">
                        <h2 className="font-sans font-normal text-lg md:text-[18px] text-black mb-6">
                            추천 이유
                        </h2>
                        <div className="w-full h-[1px] bg-[#7A7777] mb-6 shadow-sm"></div>

                        {/* 본문 텍스트 */}
                        <p className="font-sans font-normal text-base md:text-[20px] leading-relaxed text-black tracking-[0.03em] break-keep">
                            {report.reason}
                        </p>
                    </div>
                </div>

                {/* 4. 채용 공고 추천 섹션 */}
                <div className="">
                    <div className="w-full border border-[#7A7777] p-6 md:p-8 min-h-[504px]">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="font-sans font-normal text-lg md:text-[18px] text-black">
                                채용 공고 추천
                            </h2>
                            <button
                                onClick={() => navigate(`/job-postings?sort=recommendation`)}
                                className="text-gray-500 hover:text-black hover:underline text-sm font-medium flex items-center gap-1"
                            >
                                더보기
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                                </svg>
                            </button>
                        </div>
                        <div className="w-full h-[1px] bg-[#7A7777] mb-8 shadow-sm"></div>

                        {/* 공고 리스트 (Grid) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {report.recommendedJobs.slice(0, 3).map((job) => (
                                <JobCard
                                    key={job.id}
                                    job={job}
                                    onClick={() => setSelectedJob(job)}
                                />
                            ))}
                        </div>
                    </div>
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
