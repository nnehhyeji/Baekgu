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
    openDropdown,     // passed from parent to control exclusive open
    onToggleDropdown  // function to toggle global dropdown state
}) => {
    const statusMap = {
        'WRITING': '작성 중',
        'COMPLETED': '작성 완료',
        'PASSED': '합격',
        'FAILED': '불합격'
    };
    const currentStatusText = statusMap[item.status];
    const isEditing = editingId === item.id;
    // Dropdown open states based on shared parent state
    const isStatusOpen = openDropdown === `item-${item.id}`;
    const isMenuOpen = openDropdown === `menu-${item.id}`;

    return (
        <div
            onClick={() => handleCardClick(item.id, item)}
            className={`w-full bg-white border border-[#D9D9D9] h-[113px] px-8 flex items-center justify-between cursor-pointer hover:shadow-md transition-shadow relative ${isStatusOpen || isMenuOpen ? 'z-50' : 'z-10'}`}
        >
            {/* Left Content */}
            <div className="flex flex-col justify-center gap-1 flex-grow">
                <div className="flex items-center gap-2">
                    {isEditing ? (
                        <form
                            onSubmit={(e) => handleRenameSubmit(e, item.id, item.company)}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center"
                        >
                            <span className="font-['Wix_Madefor_Text'] font-bold text-[20px] leading-[25px] text-black whitespace-nowrap">
                                {item.company} -
                            </span>
                            <input
                                type="text"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                className="font-['Wix_Madefor_Text'] font-bold text-[20px] leading-[25px] text-black border-b border-black ml-1 outline-none bg-transparent"
                                autoFocus
                                onBlur={() => {
                                    // Optional: handle blur
                                }}
                            />
                        </form>
                    ) : (
                        <h3 className="font-['Wix_Madefor_Text'] font-bold text-[20px] leading-[25px] text-black">
                            {item.company} - {item.title}
                        </h3>
                    )}
                </div>
                <p className="font-['Wix_Madefor_Text'] font-normal text-[14px] leading-[18px] text-[#838383]">
                    {item.endDate ? `~ ${new Date(item.endDate).toLocaleDateString()}` : ''}
                </p>
            </div>

            {/* Right Content */}
            <div className="flex items-center gap-4 flex-shrink-0">
                <span className="font-['Wix_Madefor_Text'] font-normal text-[14px] leading-[18px] text-[#838383]">
                    마지막 수정: {item.lastModified}
                </span>

                {/* Status Dropdown */}
                <div onClick={(e) => e.stopPropagation()}>
                    <Dropdown
                        title={currentStatusText}
                        name={`item-${item.id}`}
                        options={['작성 중', '작성 완료', '합격', '불합격']}
                        selectedValue={currentStatusText}
                        isOpen={isStatusOpen}
                        onToggle={onToggleDropdown}
                        onSelect={(name, val) => {
                            const reverseMap = {
                                '작성 중': 'WRITING',
                                '작성 완료': 'COMPLETED',
                                '합격': 'PASSED',
                                '불합격': 'FAILED'
                            };
                            handleStatusChange(null, item.id, reverseMap[val]);
                        }}
                    />
                </div>

                {/* Context Menu (Three Dots) */}
                <div className="relative" onClick={(e) => e.stopPropagation()}>
                    <button
                        className="p-1 rounded-full hover:bg-gray-100 text-gray-400"
                        onClick={() => onToggleDropdown(`menu-${item.id}`)}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                        </svg>
                    </button>

                    {isMenuOpen && (
                        <div className="absolute left-full top-0 ml-2 w-32 bg-white rounded-lg shadow-lg border border-gray-100 py-1 z-50 flex flex-col">
                            <button
                                className="px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                                onClick={(e) => startEditing(e, item)}
                            >
                                이름 수정
                            </button>
                            <button
                                className="px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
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
