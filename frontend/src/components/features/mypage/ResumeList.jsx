import React from 'react';
import { FileText, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const ResumeItem = ({ company, job, time }) => {
    return (
        <div className="relative group">
            {/* 
                카드 본체 
                - group-hover 시 살짝 위로 부양
            */}
            <div className="
                bg-white border border-gray-200 rounded-lg p-5 flex items-center justify-between 
                transition-all duration-300 transform 
                group-hover:-translate-y-1 group-hover:shadow-[0_4px_20px_rgba(0,0,0,0.08)]
                relative overflow-hidden
            ">
                <div className="flex flex-col gap-1">
                    <h4 className="text-lg font-bold text-gray-800 group-hover:text-black transition-colors">{company} - {job}</h4>
                    <p className="text-xs text-gray-400">마지막 수정: {time}</p>
                </div>

                <Link to="/cover-letter/write" className="px-4 py-1.5 rounded-full border border-gray-300 text-sm text-gray-600 hover:bg-black hover:text-white hover:border-black transition-colors z-10">
                    이어서 작성
                </Link>

                {/* 
                    종이 접힘 애니메이션 (Peel Effect)
                    - 평소: w-0 h-0 (안보임)
                    - 호버: w-10 h-10 (나타남)
                    - transition으로 부드럽게 펴지고 접힘
                    - 디자인: 흰색 배경 + 회색 그라데이션 + 둥근 모서리 + 그림자
                */}
                <div
                    className="
                        absolute top-0 right-0 
                        w-0 h-0 
                        bg-gradient-to-bl from-[#f9fafb] to-white
                        border-l border-b border-gray-100
                        rounded-bl-xl
                        shadow-[ -2px 2px 4px rgba(0,0,0,0.05) ]
                        transition-all duration-300 ease-out
                        group-hover:w-10 group-hover:h-10
                        z-20
                    "
                >
                    {/* 그림자 및 입체감 디테일 (선택사항) */}
                </div>
            </div>
        </div>
    );
};

const ResumeList = () => {
    return (
        <div className="w-full">
            {/* Header */}
            <div className="flex items-center justify-between mb-4 bg-gray-50 p-3 rounded-md">
                <div className="flex items-center gap-2">
                    <FileText className="text-gray-600" size={20} />
                    <h3 className="text-lg font-bold text-gray-800">작성 중인 자기소개서</h3>
                </div>
                <Link to="/cover-letters" className="text-xs text-gray-500 flex items-center gap-1 hover:text-black">
                    더보기 <ArrowRight size={12} />
                </Link>
            </div>

            {/* List */}
            <div className="flex flex-col gap-3">
                <ResumeItem company="다우데이타" job="SW 기술 영업" time="2시간 전" />
                <ResumeItem company="다우데이타" job="SW 기술 영업" time="2시간 전" />
                <ResumeItem company="다우데이타" job="SW 기술 영업" time="2시간 전" />
            </div>
        </div>
    );
};

export default ResumeList;
