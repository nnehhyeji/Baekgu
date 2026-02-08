import React from 'react';

const AnalysisSidebar = ({ user, report, navigate, setSelectedJob }) => {
    return (
        <div className="w-[280px] shrink-0 flex flex-col gap-4 h-full overflow-hidden">
            {/* 프로필 요약 - 상단에서 시작하여 남는 공간 모두 차지 */}
            <div className="bg-[#FFF6B1] rounded-md p-4 text-black flex-1 min-h-0 flex flex-col">
                <div className="text-[15px] font-bold mb-2.5 text-black shrink-0">🌱 {user?.nickname || '사용자'}님의 프로필 요약</div>
                <div className="flex-1 overflow-y-auto yellow-card-scrollbar pr-1 text-[13px] leading-relaxed">
                    {report?.reason}
                </div>
            </div>

            {/* 채용 공고 추천 - 항상 하단 위치 */}
            <div className="bg-white rounded-md p-4 text-black shrink-0">
                <div className="flex items-center justify-between mb-2.5">
                    <div className="text-[15px] font-bold text-black">🚀 채용 공고 추천</div>
                    <button
                        onClick={() => navigate('/job-postings?sort=recommendation')}
                        className="text-sm text-gray-600 hover:text-black transition-colors"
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
    );
};

export default AnalysisSidebar;
