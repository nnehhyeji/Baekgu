import React from 'react';

const ActivityGraph = () => {
    // 기준 날짜 설정
    const startDate = new Date('2026-01-01');
    const endDate = new Date('2026-06-30');
    // 실제 서비스 배포 시 new Date() 사용, 여기서는 2026년 가정
    const today = new Date(); // 시스템 시간이 2026-01-29로 설정되어 있음

    // 총 일수 및 경과 일수 계산
    const oneDay = 1000 * 60 * 60 * 24;
    const totalTime = endDate.getTime() - startDate.getTime(); // 약 180~181일
    const passedTime = Math.max(0, today.getTime() - startDate.getTime());

    // 일 단위 변환
    const totalDays = Math.ceil(totalTime / oneDay);
    const passedDays = Math.ceil(passedTime / oneDay);
    const remainingDays = Math.max(0, totalDays - passedDays);

    // 진행률 (%)
    const percentage = ((passedDays / totalDays) * 100).toFixed(1);

    // 시각화를 위한 도트 배열 생성
    // 이미지 느낌을 살려 가로 18 x 세로 10 = 180개 (약 181일 표현)
    const columns = 18;
    const visualTotalDots = 180;

    // 진행률에 비례하여 활성화된 도트 수 계산
    const activeDotsCount = Math.floor((passedDays / totalDays) * visualTotalDots);

    // 도트 배열 생성
    const dots = Array.from({ length: visualTotalDots }, (_, i) => ({
        id: i,
        active: i < activeDotsCount
    }));

    return (
        <div className="flex flex-col items-start lg:items-end">
            {/* Dot Grid */}
            <div className="p-2">
                <div
                    className="grid gap-2"
                    style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
                >
                    {dots.map((dot) => (
                        <div
                            key={dot.id}
                            className={`w-3 h-3 rounded-full ${dot.active ? 'bg-[#C5D1B8]' : 'bg-gray-500'
                                }`}
                        />
                    ))}
                </div>
            </div>

            {/* Legend / Status Text */}
            <div className="mt-1 flex items-center justify-end gap-2 text-sm font-medium w-full">
                <span className="text-[#A3B18A] font-bold">{remainingDays}일 남음</span>
                <span className="text-gray-400">·</span>
                <span className="text-gray-500">{percentage}%</span>
            </div>
        </div>
    );
};

export default ActivityGraph;
