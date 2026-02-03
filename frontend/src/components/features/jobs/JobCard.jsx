import React from 'react';

const JobCard = ({ job, onClick }) => {
  return (
    <div
      onClick={onClick}
      className="flex flex-col group cursor-pointer border border-[#E2E8F0] bg-white rounded-none overflow-hidden shadow-[0px_4px_6px_rgba(0,0,0,0.09)] hover:shadow-lg transition-all duration-300 hover:scale-[1.03]"
    >
      {/* 이미지 / 썸네일 영역 - 4:3 비율 (244px x 178px 유사) */}
      <div className="relative w-full aspect-[4/3] bg-gray-50 overflow-hidden">
        <img
          src={job.image}
          alt={`${job.company} thumbnail`}
          className="w-full h-full object-cover object-top"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = 'https://placehold.co/400x300?text=No+Image';
          }}
        />
      </div>

      {/* 콘텐츠 영역 - padding 17px, gap 8px (Frame 6 참고) */}
      <div className="flex flex-col gap-[8px] p-[17px]">

        {/* 회사명 */}
        <div className="flex items-center gap-2">
          <h3 className="font-bold text-lg text-gray-900 group-hover:text-blue-600 transition-colors">
            {job.company}
          </h3>
        </div>

        {/* 공고 제목 */}
        <p className="text-[15px] font-medium text-gray-600 line-clamp-1">
          {job.jobTitle}
        </p>

        {/* 태그 / 메타 정보 (지역 & 경력) */}
        <div className="flex items-center gap-1 mt-1 text-[13px] text-gray-400">
          {job.tags.map((tag, index) => (
            <React.Fragment key={index}>
              <span>{tag}</span>
              {index < job.tags.length - 1 && <span>·</span>}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};

export default JobCard;
