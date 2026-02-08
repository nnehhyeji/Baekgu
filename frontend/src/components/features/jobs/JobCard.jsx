import React from 'react';

const JobCard = ({ job, onClick }) => {
  return (
    <div
      onClick={onClick}
      className="flex flex-col h-full group cursor-pointer bg-[#1A1A1A] rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1 border-[1.5px] border-transparent hover:border-white"
    >
      {/* 이미지 / 썸네일 영역 */}
      <div className="relative w-full aspect-[4/3] bg-white overflow-hidden">
        <img
          src={job.image}
          alt={`${job.company} thumbnail`}
          className="w-full h-full object-contain object-center transition-transform duration-500 group-hover:scale-105"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = 'https://placehold.co/400x300/333/999?text=No+Image';
          }}
        />
      </div>

      {/* 콘텐츠 영역 */}
      <div className="flex flex-col flex-1 p-5 gap-1">
        {/* 회사명 */}
        <h3 className="font-bold text-[18px] text-brand-lime truncate mb-1">
          {job.company}
        </h3>

        {/* 공고 제목 */}
        <p className="text-[16px] font-bold text-white truncate mb-2">
          {job.title || job.recruitTitle}
        </p>

        {/* 지역 · 경력 */}
        <div className="mt-auto flex items-center gap-2 text-[13px] text-gray-400">
          {job.location && <span>{job.location}</span>}
          {job.location && job.tags.length > 0 && <span>·</span>}
          {job.tags.map((tag, index) => (
            <span key={index}>{tag} {index < job.tags.length - 1 && '· '}</span>
          ))}
        </div>


      </div>
    </div>
  );
};

export default JobCard;
