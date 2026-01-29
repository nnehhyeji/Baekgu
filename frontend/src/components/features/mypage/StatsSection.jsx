import React from 'react';

const StatCard = ({ title, count, unit, highlight = false, badgeText = null }) => {
    return (
        <div className="bg-gray-50 p-6 rounded-sm flex flex-col justify-between h-28 relative">
            <div className="flex justify-between items-start">
                <h3 className="text-gray-400 text-sm font-medium leading-tight">{title}</h3>
                {badgeText && (
                    <span className="text-[10px] text-gray-400 border border-gray-200 rounded-full px-2 py-0.5 bg-white">
                        {badgeText}
                    </span>
                )}
            </div>
            <div className="flex items-baseline gap-1 mt-2">
                <span className="text-3xl font-bold text-gray-400">{count}</span>
                <span className="text-sm text-gray-400">{unit}</span>
            </div>
        </div>
    );
};

const StatsSection = () => {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
            <StatCard title="작성한 자소서" count="24" unit="건" badgeText="+3건 (이번주)" />
            <StatCard title="관심 공고" count="15" unit="건" />
            <StatCard title="AI 분석 횟수" count="42" unit="건" />
            <StatCard title="서류 합격률" count="50" unit="%" />
        </div>
    );
};

export default StatsSection;
