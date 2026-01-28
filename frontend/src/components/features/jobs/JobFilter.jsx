import React, { useState } from 'react';
import Dropdown from '../../common/Dropdown';

const JobFilter = () => {
    // 필터 상태
    const [activeFilter, setActiveFilter] = useState('All');
    // 각 드롭다운의 선택된 값 저장
    const [selectedFilters, setSelectedFilters] = useState({
        recruit: '채용형태',
        company: '기업형태'
    });

    const [openDropdown, setOpenDropdown] = useState(null); // 'recruit' | 'company' | null

    const toggleDropdown = (name) => {
        if (openDropdown === name) {
            setOpenDropdown(null);
        } else {
            setOpenDropdown(name);
        }
    };

    const handleSelectOption = (name, option) => {
        // 특정 필터의 선택된 값 업데이트
        setSelectedFilters(prev => ({
            ...prev,
            [name]: option
        }));
        setOpenDropdown(null); // 드롭다운 닫기
        setActiveFilter('Custom'); // 'All' 선택 해제
    };

    const handleAllClick = () => {
        setActiveFilter('All');
        // 'All' 클릭 시 드롭다운 선택 초기화
        setSelectedFilters({
            recruit: '채용형태',
            company: '기업형태'
        });
    };

    // All 버튼을 위한 색상 상수
    const ACTIVE_BG = "bg-[#8B3834]";
    const ACTIVE_TEXT = "text-white";
    const INACTIVE_BORDER = "border-[#8B3834]";
    const INACTIVE_TEXT = "text-[#8B3834]";

    return (
        <div className="flex flex-wrap items-center justify-center gap-4 w-full">
            {/* 좌측: 필터 버튼 영역 */}
            <div className="flex items-center gap-3">
                {/* All 버튼 */}
                <button
                    onClick={handleAllClick}
                    className={`
                        px-6 py-2 rounded-full text-[15px] border transition-colors font-medium
                        ${activeFilter === 'All'
                            ? `${ACTIVE_BG} ${ACTIVE_TEXT} border-transparent`
                            : `bg-white ${INACTIVE_BORDER} ${INACTIVE_TEXT} hover:bg-red-50`
                        }
                    `}
                >
                    All
                </button>

                {/* 재사용 가능한 드롭다운 컴포넌트 */}
                <Dropdown
                    title="채용형태"
                    name="recruit"
                    options={['대기업', '중견기업', '공공기관', '기타']}
                    selectedValue={selectedFilters.recruit}
                    isOpen={openDropdown === 'recruit'}
                    onToggle={toggleDropdown}
                    onSelect={handleSelectOption}
                />

                <Dropdown
                    title="기업형태"
                    name="company"
                    options={['신입', '경력', '계약직', '인턴', '교육']}
                    selectedValue={selectedFilters.company}
                    isOpen={openDropdown === 'company'}
                    onToggle={toggleDropdown}
                    onSelect={handleSelectOption}
                />
            </div>

            {/* 우측: 검색창 */}
            <div className="relative ml-2">
                <input
                    type="text"
                    placeholder=""
                    className="pl-4 pr-10 py-2 w-[240px] border border-[#8B3834] rounded-full text-sm outline-none text-[#8B3834] placeholder-red-300 focus:ring-1 focus:ring-[#8B3834]"
                />
                <button className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8B3834] cursor-pointer">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                    </svg>
                </button>
            </div>
        </div>
    );
};

export default JobFilter;
