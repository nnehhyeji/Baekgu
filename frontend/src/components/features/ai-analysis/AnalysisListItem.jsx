import React from 'react';

const AnalysisListItem = ({ report, color, onNavigate, onEdit, onDelete }) => {
    const isDark = ['#3F3D56', '#1A4D49'].includes(color);
    const textColor = isDark ? 'text-white' : 'text-gray-900';
    const btnBg = '#1A1A1A';
    const btnText = '#FFFFFF';

    const dateTimeStr = [report.date, report.time].filter(Boolean).join(' ');

    return (
        <div
            className="w-full aspect-[185/241] p-5 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-2 hover:shadow-xl"
            style={{ backgroundColor: color }}
        >
            {/* 상단: 날짜/시간 */}
            <div className={`text-left ${textColor} font-normal text-[14px] leading-tight mb-auto`}>
                {dateTimeStr || report.title || '분석 리포트'}
            </div>

            {/* 하단: 버튼과 수정/삭제 */}
            <div className="w-full flex items-end justify-between gap-2">
                {/* 분석 확인하기 버튼 (왼쪽) */}
                <button
                    onClick={() => onNavigate(report.id)}
                    className="flex-shrink-0 px-3 py-1.5 rounded-full text-[10px] font-normal tracking-wide transition-opacity hover:opacity-90 flex items-center justify-center shadow-md font-['Wix_Madefor_Text'] whitespace-nowrap"
                    style={{ backgroundColor: btnBg, color: btnText }}
                >
                    분석 확인하기
                </button>

                {/* 수정 / 삭제 (오른쪽) */}
                <div className={`flex items-center gap-1 text-[11px] opacity-70 mb-1 flex-shrink-0 border-b-[0.5px] ${isDark ? 'border-white' : 'border-gray-900'} pb-0.5`}>
                    <button
                        onClick={(e) => { e.stopPropagation(); onEdit(report.id, report.title); }}
                        className={`${textColor} font-normal font-['Wix_Madefor_Text'] whitespace-nowrap hover:font-medium`}
                    >
                        수정
                    </button>
                    <span className={`${textColor}`}>/</span>
                    <button
                        onClick={(e) => { e.stopPropagation(); onDelete(report.id); }}
                        className={`${textColor} font-normal font-['Wix_Madefor_Text'] whitespace-nowrap hover:font-medium`}
                    >
                        삭제
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AnalysisListItem;
