import React from 'react';

const Dropdown = ({
    title,
    name,
    options,
    selectedValue,
    isOpen,
    onToggle,
    onSelect,
    // 커스텀 스타일 Props
    activeClass = "bg-[#8B3834] text-white border-transparent",
    inactiveBorderClass = "border-[#8B3834]",
    inactiveTextClass = "text-[#8B3834] bg-white",
    hoverClass = "hover:bg-red-50",
    optionHoverClass = "hover:text-[#8B3834] hover:bg-gray-50",
    optionSelectedClass = "font-bold text-[#8B3834]",
    roundedClass = "rounded-full"
}) => {

    // 선택된 값이 있으면 그 값을 사용, 없으면 제목(title)을 사용
    const displayLabel = selectedValue || title;
    const isSelected = displayLabel !== title;

    return (
        <div className="relative">
            <button
                onClick={() => onToggle(name)}
                className={`
                    px-5 py-2 ${roundedClass} text-[15px] border transition-colors flex items-center gap-2
                    ${isSelected || isOpen
                        ? activeClass
                        : `${inactiveBorderClass} ${inactiveTextClass} ${hoverClass}`
                    }
                `}
            >
                {displayLabel}
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                </svg>
            </button>

            {/* 드롭다운 메뉴 */}
            {isOpen && (
                <div className="absolute top-full left-0 mt-2 w-full bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50 flex flex-col items-center">
                    {options.map((option) => (
                        <button
                            key={option}
                            className={`w-full py-2 text-sm text-gray-700 transition-colors ${optionHoverClass} ${selectedValue === option ? optionSelectedClass : ''}`}
                            onClick={() => onSelect(name, option)}
                        >
                            {option}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Dropdown;
