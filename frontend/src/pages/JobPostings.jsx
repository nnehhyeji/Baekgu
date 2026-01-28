import React from 'react';
import JobCard from '../components/features/jobs/JobCard';
import JobFilter from '../components/features/jobs/JobFilter';

const JobPostings = () => {
    // 스크린샷과 일치하는 임시 데이터 (Mock Data)
    const jobs = [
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

    return (
        <div className="min-h-screen bg-white pb-20">
            {/* 히어로 섹션 (상단 배너) */}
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
                    <JobFilter />
                </div>

                {/* 공고 카운트 */}
                <div className="mb-6">
                    <p className="text-sm font-bold text-[#9FAA7C]">{272}개의 포지션이 열려있어요.</p>
                </div>

                {/* 공고 그리드 리스트 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-12">
                    {jobs.map((job) => (
                        <JobCard key={job.id} job={job} />
                    ))}
                </div>
            </div>
        </div>
    );
};

export default JobPostings;
