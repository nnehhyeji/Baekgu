import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import JobCard from '../components/features/jobs/JobCard';
import JobFilter from '../components/features/jobs/JobFilter';
import JobDetailModal from '../components/features/jobs/JobDetailModal';

// 스크린샷과 일치하는 임시 데이터 (Mock Data)
const MOCK_JOBS = [
    {
        id: 1,
        company: '빗썸',
        title: '백엔드 개발자',
        image: 'https://placehold.co/400x300/orange/white?text=Bithumb',
        tags: ['서울 강남구', '경력'],
    },
    {
        id: 2,
        company: '룩핀',
        title: '백엔드 개발자',
        image: 'https://placehold.co/400x300/blue/white?text=LOOKPIN',
        tags: ['서울 강남구', '신입'],
    },
    {
        id: 3,
        company: '무신사페이먼츠',
        title: 'DevOps Engineer',
        image: 'https://placehold.co/400x300/black/white?text=Musinsa',
        tags: ['서울 성동구', '경력'],
    },
    {
        id: 4,
        company: '무신사페이먼츠',
        title: 'DevOps Engineer',
        image: 'https://placehold.co/400x300/black/white?text=Musinsa',
        tags: ['서울 성동구', '경력'],
    },
    {
        id: 5,
        company: '무신사페이먼츠',
        title: 'DevOps Engineer',
        image: 'https://placehold.co/400x300/black/white?text=Musinsa',
        tags: ['서울 성동구', '경력'],
    },
    {
        id: 6,
        company: '빗썸',
        title: '백엔드 개발자',
        image: 'https://placehold.co/400x300/orange/white?text=Bithumb',
        tags: ['서울 강남구', '경력'],
    },
    {
        id: 7,
        company: '룩핀',
        title: '백엔드 개발자',
        image: 'https://placehold.co/400x300/blue/white?text=LOOKPIN',
        tags: ['서울 강남구', '신입'],
    },
    {
        id: 8,
        company: '무신사페이먼츠',
        title: 'DevOps Engineer',
        image: 'https://placehold.co/400x300/black/white?text=Musinsa',
        tags: ['서울 성동구', '경력'],
    },
    {
        id: 9,
        company: '무신사페이먼츠',
        title: 'DevOps Engineer',
        image: 'https://placehold.co/400x300/black/white?text=Musinsa',
        tags: ['서울 성동구', '경력'],
    },
    {
        id: 10,
        company: '무신사페이먼츠',
        title: 'DevOps Engineer',
        image: 'https://placehold.co/400x300/black/white?text=Musinsa',
        tags: ['서울 성동구', '경력'],
    },
];

const JobPostings = () => {
    // 필터링된 공고 목록 상태
    const [filteredJobs, setFilteredJobs] = useState(MOCK_JOBS);
    // 선택된 공고 상태 (모달용)
    const [selectedJob, setSelectedJob] = useState(null);
    const [searchParams, setSearchParams] = useSearchParams();

    // URL 파라미터가 변경될 때마다 모달 상태 업데이트 및 정렬 처리
    useEffect(() => {
        const jobId = searchParams.get('jobId');
        const sort = searchParams.get('sort');

        // 정렬 처리
        let jobs = [...MOCK_JOBS];
        if (sort === 'recommendation') {
            // 추천순 정렬 시뮬레이션 (AI 분석 결과의 recommendedJobs 순서와 맞춤)
            // 여기서는 임시로 특정 ID 순서로 정렬 (1, 2, 3이 상위로 오도록)
            const recommendedIds = [1, 2, 3];
            jobs.sort((a, b) => {
                const aIndex = recommendedIds.indexOf(a.id);
                const bIndex = recommendedIds.indexOf(b.id);

                if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
                if (aIndex !== -1) return -1;
                if (bIndex !== -1) return 1;
                return 0;
            });
            setFilteredJobs(jobs);
        } else {
            // 기본 정렬 (초기화)
            setFilteredJobs(MOCK_JOBS);
        }

        // 모달 처리
        if (jobId) {
            const job = MOCK_JOBS.find(j => j.id === parseInt(jobId));
            if (job) {
                setSelectedJob(job);
            } else {
                setSelectedJob(null);
            }
        } else {
            setSelectedJob(null);
        }
    }, [searchParams]);

    // 검색 핸들러
    const handleSearch = (keyword) => {
        if (!keyword.trim()) {
            setFilteredJobs(MOCK_JOBS); // 검색어 없으면 전체 보여주기
            return;
        }

        const lowerKeyword = keyword.toLowerCase();
        const results = MOCK_JOBS.filter(job =>
            job.company.toLowerCase().includes(lowerKeyword) ||
            job.title.toLowerCase().includes(lowerKeyword)
        );
        setFilteredJobs(results);
    };

    // 공고 클릭 핸들러
    const handleJobClick = (job) => {
        setSearchParams({ jobId: job.id });
    };

    // 모달 닫기
    const handleCloseModal = () => {
        setSearchParams({});
    };

    return (
        <div className="min-h-screen bg-white pb-20">
            {/* 히어로 섹션 (상단 배너) */}
            {/* 상단 배너 색상은 원 #CCD08F 색상인데, 생각보다 노랗다. 이거 확인해보기 */}
            <div className="bg-[#CFD8A9] w-full py-20 px-8 mb-12">
                <div className="max-w-[1400px] mx-auto">
                    <h1 className="text-3xl font-serif font-bold text-gray-900 mb-2">
                        Baekgu 공고 추천
                    </h1>
                    <p className="text-xl text-gray-800">
                        쌓아온 시간이 가장 밝게 빛날 수 있는 곳으로 연결합니다.
                    </p>
                </div>
            </div>

            <div className="max-w-[1400px] mx-auto px-8">
                {/* 필터 영역 */}
                <div className="flex justify-center mb-12">
                    <JobFilter onSearch={handleSearch} />
                </div>

                {/* 공고 카운트 */}
                <div className="mb-6">
                    <p className="text-sm text-black">
                        <span className="text-[#A0AB66] font-bold">{filteredJobs.length}</span>개의 포지션이 열려있어요.
                    </p>
                </div>

                {/* 공고 그리드 리스트 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-12">
                    {filteredJobs.length > 0 ? (
                        filteredJobs.map((job) => (
                            <JobCard
                                key={job.id}
                                job={job}
                                onClick={() => handleJobClick(job)}
                            />
                        ))
                    ) : (
                        <div className="col-span-full py-20 text-center text-gray-500">
                            검색 결과가 없습니다.
                        </div>
                    )}
                </div>
            </div>

            {/* 공고 상세 모달 */}
            {selectedJob && (
                <JobDetailModal
                    job={selectedJob}
                    onClose={handleCloseModal}
                />
            )}
        </div>
    );
};

export default JobPostings;
