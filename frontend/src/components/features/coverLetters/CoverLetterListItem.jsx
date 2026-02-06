import React, { useState } from 'react';
import Dropdown from '../../common/Dropdown';

const CoverLetterListItem = ({
    item,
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

    return (
        <div
            onClick={() => handleCardClick(item.id, item)}
            className={`w-full bg-white border border-[#D9D9D9] min-h-[110px] md:h-[120px] pl-5 md:pl-10 pr-2 md:pr-4 py-4 md:py-0 flex items-center justify-between cursor-pointer hover:shadow-lg transition-all rounded-none group relative ${isStatusOpen || isMenuOpen ? 'z-50' : 'z-10'}`}
        >
            {/* Left Content */}
            <div className="flex flex-col justify-center gap-1 flex-grow min-w-0">
                <div className="flex items-center gap-2 w-full pr-4">
                    {isEditing ? (
                        <form
                            onSubmit={(e) => handleRenameSubmit(e, item.id, item.company)}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center w-full min-w-0"
                        >
                            <span className="font-wix font-bold text-[18px] md:text-[20px] leading-tight md:leading-[25px] text-black whitespace-nowrap shrink-0">
                                {item.company} -
                            </span>
                            <input
                                type="text"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                className="font-wix font-bold text-[18px] md:text-[20px] leading-tight md:leading-[25px] text-black border-b border-black ml-1 outline-none bg-transparent flex-grow min-w-0"
                                autoFocus
                            />
                        </form>
                    ) : (
                        <h3 className="font-wix font-bold text-[18px] md:text-[20px] leading-tight md:leading-[25px] text-black group-hover:text-primary transition-colors truncate w-full">
                            {item.company} - {item.title}
                        </h3>
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
                    <p className="font-wix font-normal text-[13px] md:text-[14px] leading-[18px] text-[#A0A0A0] whitespace-nowrap">
                        마감일: {item.endDate ? new Date(item.endDate).toLocaleDateString() : '상시채용'}
                    </p>
                    <span className="md:hidden font-wix font-normal text-[13px] text-[#838383] whitespace-nowrap">
                        마지막 수정: {item.lastModified}
                    </span>
                </div>
            </div>

            {/* Right Content */}
            <div className="flex items-center gap-4 md:gap-8 flex-shrink-0">
                {/* 마지막 수정 시간 (Desktop only) */}
                <span className="hidden md:block font-wix font-normal text-[14px] leading-[18px] text-[#838383] whitespace-nowrap">
                    마지막 수정: {item.lastModified}
                </span>

                {/* Status Dropdown */}
                <div onClick={(e) => e.stopPropagation()} className="relative">
                    <button
                        onClick={() => onToggleDropdown(`item-${item.id}`)}
                        className="w-[85px] md:w-[120px] h-[34px] md:h-[40px] bg-white border border-[#D6D6D6] rounded-[10px] flex items-center justify-center font-wix font-normal text-[14px] md:text-[16px] text-black hover:bg-gray-50 transition-colors"
                    >
                        {currentStatusText}
                    </button>

                    {isStatusOpen && (
                        <div className="absolute top-[38px] md:top-[46px] right-0 md:left-0 w-[110px] md:w-[120px] bg-white border border-[#D6D6D6] rounded-[10px] shadow-xl z-[100] overflow-hidden">
                            {['작성 중', '작성 완료', '합격', '불합격'].map((opt) => (
                                <button
                                    key={opt}
                                    className={`w-full h-[34px] md:h-[40px] px-4 text-left text-[13px] md:text-[14px] hover:bg-gray-50 transition-colors ${opt === currentStatusText ? 'bg-gray-50 font-bold' : ''}`}
                                    onClick={() => {
                                        const reverseMap = {
                                            '작성 중': 'WRITING',
                                            '작성 완료': 'COMPLETED',
                                            '합격': 'PASSED',
                                            '불합격': 'FAILED'
                                        };
                                        handleStatusChange(null, item.id, reverseMap[opt]);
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
                        className="p-1 md:p-2 rounded-full hover:bg-gray-100 text-gray-300 group-hover:text-gray-500 transition-colors"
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
        </div>
    );
};

export default CoverLetterListItem;
