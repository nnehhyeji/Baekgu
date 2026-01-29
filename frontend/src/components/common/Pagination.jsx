import React from 'react';

const Pagination = ({ page, totalPages, onPageChange }) => {
    // If only 1 page, don't show pagination (optional design choice, strictness depends on requirements)
    // But currently we want to show it.

    return (
        <div className="flex flex-row items-start justify-center gap-[5px] mt-12">
            {/* First Page */}
            <button
                onClick={() => onPageChange(0)}
                disabled={page === 0}
                className="w-[32px] h-[32px] flex flex-col justify-center items-center bg-white border border-[#F1F1F1] rounded-[32px] cursor-pointer hover:bg-gray-50 disabled:opacity-50"
            >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M11 4L7 8L11 12" stroke="#333333" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M7 4L3 8L7 12" stroke="#333333" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </button>

            {/* Prev Page */}
            <button
                onClick={() => onPageChange(Math.max(0, page - 1))}
                disabled={page === 0}
                className="w-[32px] h-[32px] flex flex-col justify-center items-center bg-white border border-[#F1F1F1] rounded-[32px] cursor-pointer hover:bg-gray-50 disabled:opacity-50"
            >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M10 4L6 8L10 12" stroke="#333333" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </button>

            {/* Page Numbers */}
            {Array.from({ length: totalPages }, (_, i) => (
                <button
                    key={i}
                    onClick={() => onPageChange(i)}
                    className={`w-[32px] h-[32px] flex flex-col justify-center items-center rounded-[32px] font-['Open_Sans'] font-semibold text-[13px] leading-[18px] ${page === i
                            ? 'bg-[#C2BAB5] text-white'
                            : 'bg-white border border-[#F1F1F1] text-[#333333] cursor-pointer hover:bg-gray-50'
                        }`}
                >
                    {i + 1}
                </button>
            ))}

            {/* Next Page */}
            <button
                onClick={() => onPageChange(Math.min(totalPages - 1, page + 1))}
                disabled={page === totalPages - 1}
                className="w-[32px] h-[32px] flex flex-col justify-center items-center bg-white border border-[#F1F1F1] rounded-[32px] cursor-pointer hover:bg-gray-50 disabled:opacity-50"
            >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M6 4L10 8L6 12" stroke="#333333" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </button>

            {/* Last Page */}
            <button
                onClick={() => onPageChange(totalPages - 1)}
                disabled={page === totalPages - 1}
                className="w-[32px] h-[32px] flex flex-col justify-center items-center bg-white border border-[#F1F1F1] rounded-[32px] cursor-pointer hover:bg-gray-50 disabled:opacity-50"
            >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M5 4L9 8L5 12" stroke="#333333" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M9 4L13 8L9 12" stroke="#333333" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </button>
        </div>
    );
};

export default Pagination;
