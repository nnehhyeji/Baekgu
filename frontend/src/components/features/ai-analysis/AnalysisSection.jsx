import React from 'react';

const AnalysisSection = ({ title, children, rightElement, className = '' }) => {
    return (
        <div className={`w-full border border-[#7A7777] p-6 md:p-8 relative ${className}`}>
            <div className="flex justify-between items-center mb-6">
                <h2 className="font-sans font-normal text-lg md:text-[18px] text-black">
                    {title}
                </h2>
                {rightElement && (
                    <div className="flex-shrink-0">
                        {rightElement}
                    </div>
                )}
            </div>

            <div className="w-full h-[1px] bg-[#7A7777] mb-6 shadow-sm"></div>

            {children}
        </div>
    );
};

export default AnalysisSection;
