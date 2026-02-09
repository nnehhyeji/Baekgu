import React, { useState } from 'react';
import Dropdown from '../../common/Dropdown';

const CoverLetterListItem = ({
    item,
    bgColor,
    isDark,
    editingId,
    editValue,
    setEditValue,
    startEditing,
    handleRenameSubmit,
    handleCardClick,
    handleStatusChange,
    handleDelete,
    openDropdown,
    onToggleDropdown
}) => {
    const statusMap = {
        'WRITING': '작성 중',
        'COMPLETED': '작성 완료',
        'PASSED': '합격',
        'FAILED': '불합격'
    };
    const currentStatusText = statusMap[item.status];
    const isEditing = editingId === item.id;
    const isStatusOpen = openDropdown === `item-${item.id}`;
    const isMenuOpen = openDropdown === `menu-${item.id}`;

    // Determine text colors based on background
    const textColor = isDark ? 'text-white' : 'text-gray-900';
    const subTextColor = isDark ? 'text-white/70' : 'text-gray-500';

    // Status styling based on theme and status type
    // Status styling based on theme and status type
    // Status styling based on theme and status type
    const getStatusStyle = () => {
        const baseStyle = isDark
            ? 'bg-white/10 backdrop-blur-sm transition-all duration-300'
            : 'bg-black/5 backdrop-blur-sm transition-all duration-300';

        if (item.status === 'WRITING') {
            return `${baseStyle} opacity-90 font-medium ${isDark ? 'text-white' : 'text-black'}`;
        }
        return `${baseStyle} opacity-50 ${isDark ? 'text-white/60' : 'text-gray-600'}`;
    };

    return (
        <div
            onClick={() => handleCardClick(item.id, item)}
            className={`w-full min-h-[90px] md:h-[100px] pl-5 md:pl-10 pr-2 md:pr-4 py-4 md:py-0 flex items-center justify-between cursor-pointer hover:shadow-2xl transition-all duration-300 rounded-none group relative ${isStatusOpen || isMenuOpen ? 'z-50' : 'z-10'}`}
            style={{ backgroundColor: bgColor }}
        >
            {/* Left Content */}
            <div className={`flex flex-col justify-center gap-1 flex-grow min-w-0 transition-transform duration-300 group-hover:translate-x-1`}>
                <div className="flex items-center gap-2 w-full pr-4">
                    {isEditing ? (
                        <form
                            onSubmit={(e) => handleRenameSubmit(e, item.id, item.company)}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center w-full min-w-0"
                        >
                            <span className={`font-wix font-bold text-[18px] md:text-[20px] leading-tight md:leading-[25px] ${textColor} whitespace-nowrap shrink-0`}>
                                {item.company} -
                            </span>
                            <input
                                type="text"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                className={`font-wix font-bold text-[18px] md:text-[20px] leading-tight md:leading-[25px] ${textColor} border-b ${isDark ? 'border-white' : 'border-black'} ml-1 outline-none bg-transparent flex-grow min-w-0`}
                                autoFocus
                            />
                        </form>
                    ) : (
                        <h3 className={`font-wix font-bold text-[18px] md:text-[20px] leading-tight md:leading-[25px] ${textColor} group-hover:opacity-80 transition-opacity truncate w-full`}>
                            {item.company} - {item.title}
                        </h3>
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
                    <p className={`font-wix font-normal text-[13px] md:text-[14px] leading-[18px] ${subTextColor} whitespace-nowrap`}>
                        마감일: {item.endDate ? new Date(item.endDate).toLocaleDateString() : '상시채용'}
                    </p>
                    <span className={`md:hidden font-wix font-normal text-[13px] ${subTextColor} whitespace-nowrap`}>
                        마지막 수정: {item.lastModified}
                    </span>
                </div>
            </div>

            {/* Right Content */}
            <div className={`flex items-center gap-4 md:gap-8 flex-shrink-0 relative transition-transform duration-300 group-hover:-translate-x-1 ${isStatusOpen || isMenuOpen ? 'z-30' : 'z-10'}`}>
                {/* 마지막 수정 시간 (Desktop only) */}
                <span className={`hidden md:block font-wix font-normal text-[14px] leading-[18px] ${subTextColor} whitespace-nowrap`}>
                    마지막 수정: {item.lastModified}
                </span>

                {/* Status Dropdown */}
                <div onClick={(e) => e.stopPropagation()} className="relative">
                    <button
                        onClick={() => onToggleDropdown(`item-${item.id}`)}
                        className={`w-[80px] md:w-[100px] h-[30px] md:h-[34px] rounded-[10px] flex items-center justify-center gap-2 font-wix text-[12px] md:text-[14px] transition-all duration-300 shadow-sm ${getStatusStyle()} hover:ring-2 ${isDark ? 'hover:ring-white/10' : 'hover:ring-black/10'}`}
                    >
                        {currentStatusText}
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={1.5}
                            stroke="currentColor"
                            className={`w-3 h-3 md:w-3.5 md:h-3.5 transition-transform duration-200 ${isStatusOpen ? 'rotate-180' : ''}`}
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                        </svg>
                    </button>

                    {isStatusOpen && (
                        <div
                            className="absolute top-[50px] left-1/2 -translate-x-1/2 w-[120px] bg-white rounded-[20px] shadow-[0_10px_30px_rgba(0,0,0,0.15)] z-[100] overflow-hidden py-2 flex flex-col items-center justify-center cursor-default"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {['작성 중', '작성 완료', '합격', '불합격'].map((opt) => (
                                <button
                                    key={opt}
                                    className={`w-full py-2 text-center text-[14px] font-['Wix_Madefor_Text'] text-[#3F3D56] hover:bg-[#FFF8F3] transition-colors ${opt === currentStatusText ? 'font-bold' : 'font-medium'}`}
                                    onClick={() => {
                                        const reverseMap = {
                                            '작성 중': 'WRITING',
                                            '작성 완료': 'COMPLETED',
                                            '합격': 'PASSED',
                                            '불합격': 'FAILED'
                                        };
                                        handleStatusChange(null, item.id, reverseMap[opt]);
                                        onToggleDropdown(null); // Close dropdown after selection
                                    }}
                                >
                                    {opt}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Context Menu */}
                <div className="relative" onClick={(e) => e.stopPropagation()}>
                    <button
                        className={`p-1 md:p-2 rounded-full hover:bg-black/10 transition-colors ${textColor} opacity-60 hover:opacity-100`}
                        onClick={() => onToggleDropdown(`menu-${item.id}`)}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 md:h-6 md:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                        </svg>
                    </button>

                    {isMenuOpen && (
                        <div className="absolute right-0 top-full mt-2 w-32 bg-white rounded-[10px] shadow-2xl border border-gray-100 py-2 z-50">
                            <button
                                className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                                onClick={(e) => startEditing(e, item)}
                            >
                                이름 수정
                            </button>
                            <button
                                className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                                onClick={(e) => handleDelete(e, item.id)}
                            >
                                삭제
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Dog-ear Effect Container */}
            <div className="absolute top-0 right-0 z-20 pointer-events-none">
                {/* 1. The 'Hole' (Black Triangle covering the card corner) */}
                <div className="
                    absolute top-0 right-0
                    w-0 h-0
                    border-t-[0px] border-l-[0px] border-t-black border-l-transparent border-solid
                    transition-all duration-300 ease-out
                    group-hover:border-t-[25px] group-hover:border-l-[25px]
                " />

                {/* 2. The 'Flap' (Triangle folding over) */}
                <div className="
                    absolute top-0 right-0
                    w-0 h-0
                    border-b-[0px] border-r-[0px] border-b-black/10 border-r-transparent border-solid
                    transition-all duration-300 ease-out
                    group-hover:border-b-[25px] group-hover:border-r-[25px]
                    drop-shadow-sm
                "
                    style={{
                        borderBottomColor: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.2)'
                    }}
                />
            </div>
        </div>
    );
};

export default CoverLetterListItem;
