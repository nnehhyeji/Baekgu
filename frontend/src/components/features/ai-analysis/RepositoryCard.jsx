import React from 'react';

const RepositoryCard = ({ repo, onClick }) => {
    return (
        <div
            onClick={onClick}
            className="w-full aspect-[391/204] min-h-[204px] bg-[#9FAA7C] p-6 lg:p-8 flex flex-col items-center justify-start cursor-pointer hover:opacity-90 transition-opacity"
        >
            {/* 레포지토리 이름 */}
            <h3 className="font-sans font-normal text-lg md:text-[18px] leading-snug text-white mb-4 text-center">
                {repo.name}
            </h3>
            {/* 설명 */}
            <p className="font-sans font-normal text-base md:text-[20px] leading-snug text-white text-center break-keep">
                {repo.description}
            </p>
        </div>
    );
};

export default RepositoryCard;
