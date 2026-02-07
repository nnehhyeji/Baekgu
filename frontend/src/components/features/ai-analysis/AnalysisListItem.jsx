import React, { useState, useEffect, useRef } from 'react';

const AnalysisListItem = ({ report, color, onNavigate, onEdit, onDelete }) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef(null);
    const buttonRef = useRef(null);

    const isDark = ['#3F3D56', '#1A4D49'].includes(color);
    const textColor = isDark ? 'text-white' : 'text-gray-900';
    const btnBg = '#1A1A1A';
    const btnText = '#FFFFFF';

    // 외부 클릭 시 메뉴 닫기
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                isMenuOpen &&
                menuRef.current &&
                !menuRef.current.contains(event.target) &&
                buttonRef.current &&
                !buttonRef.current.contains(event.target)
            ) {
                setIsMenuOpen(false);
            }
        };

        if (isMenuOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isMenuOpen]);

    const handleMenuToggle = (e) => {
        e.stopPropagation();
        setIsMenuOpen(!isMenuOpen);
    };

    const handleEditClick = (e) => {
        e.stopPropagation();
        onEdit(report.id, report.title);
        setIsMenuOpen(false);
    };

    const handleDeleteClick = (e) => {
        e.stopPropagation();
        onDelete(report.id);
        setIsMenuOpen(false);
    };

    return (
        <div
            onClick={() => onNavigate(report.id, report.title)}
            className="w-full aspect-[185/241] p-5 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-2 hover:shadow-xl cursor-pointer rounded-none"
            style={{ backgroundColor: color }}
        >
            <div className={`mt-4 text-left ${textColor} font-light text-[22px] leading-tight line-clamp-3 break-keep mb-auto`}>
                {report.title || '분석 리포트'}
            </div>

            <div className="w-full flex items-end justify-between gap-2 relative">
                {/* 시각적으로는 버튼처럼 보이지만 실제로는 카드 전체 클릭 영역의 일부로 동작 */}
                <div
                    className="flex-shrink-0 px-3 py-1.5 rounded-full text-[10px] font-normal tracking-wide flex items-center justify-center shadow-md font-['Wix_Madefor_Text'] whitespace-nowrap cursor-pointer hover:opacity-90 transition-opacity"
                    style={{ backgroundColor: btnBg, color: btnText }}
                >
                    분석 확인하기
                </div>

                <div className="relative">
                    <button
                        ref={buttonRef}
                        onClick={handleMenuToggle}
                        className={`p-1.5 rounded-full hover:bg-white/10 transition-colors ${textColor}`}
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="transform rotate-90">
                            <path d="M12 13C12.5523 13 13 12.5523 13 12C13 11.4477 12.5523 11 12 11C11.4477 11 11 11.4477 11 12C11 12.5523 11.4477 13 12 13Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M19 13C19.5523 13 20 12.5523 20 12C20 11.4477 19.5523 11 19 11C18.4477 11 18 11.4477 18 12C18 12.5523 18.4477 13 19 13Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M5 13C5.5523 13 6 12.5523 6 12C6 11.4477 5.5523 11 5 11C4.4477 11 4 11.4477 4 12C4 12.5523 4.4477 13 5 13Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </button>

                    {/* Dropdown Menu - 방향 수정: bottom-full -> top-full, mt-2 추가 */}
                    {isMenuOpen && (
                        <div
                            ref={menuRef}
                            className="absolute top-full right-0 mt-2 w-[100px] bg-white rounded-lg shadow-xl z-50 overflow-hidden py-1 animate-fadeIn transform origin-top-right"
                            onClick={(e) => e.stopPropagation()} // 메뉴 내부 클릭 시 전파 중단 (필요 시)
                        >
                            <button
                                onClick={handleEditClick}
                                className="w-full text-left px-4 py-2.5 text-[13px] text-gray-700 hover:bg-gray-50 font-['Wix_Madefor_Text'] transition-colors"
                            >
                                이름 수정
                            </button>
                            <div className="h-[1px] bg-gray-100 mx-2"></div>
                            <button
                                onClick={handleDeleteClick}
                                className="w-full text-left px-4 py-2.5 text-[13px] text-red-500 hover:bg-red-50 font-['Wix_Madefor_Text'] transition-colors"
                            >
                                삭제
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AnalysisListItem;
