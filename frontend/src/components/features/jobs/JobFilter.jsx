import React, { useState, useEffect, useRef } from 'react';
import Dropdown from '../../common/Dropdown';

const JobFilter = ({ onSearch, onFilterChange }) => {
    // 필터 상태
    const [activeFilter, setActiveFilter] = useState('All');
    // 각 드롭다운의 선택된 값 저장
    const [selectedFilters, setSelectedFilters] = useState({
        recruit: '채용형태',
        company: '기업형태'
    });

    const companyOptions = ['전체', '대기업', '중견기업', '공공기관', '기타'];
    const recruitOptions = ['전체', '신입', '경력', '계약직', '인턴', '교육'];

    // 검색 오버레이 상태
    const [isSearchActive, setIsSearchActive] = useState(false);
    const searchInputRef = useRef(null);

    const [openDropdown, setOpenDropdown] = useState(null); // 'recruit' | 'company' | null

    // 검색어 상태 (작은 검색창에 표시용)
    const [searchTerm, setSearchTerm] = useState('');

    // 검색 실행 핸들러
    const handleSearchSubmit = (e) => {
        if (e.key === 'Enter') {
            const keyword = e.target.value;
            setSearchTerm(keyword); // 표시되는 검색어 업데이트
            if (onSearch) {
                onSearch(keyword);
            }
            setIsSearchActive(false); // 오버레이 닫기
        }
    };

    // ESC 키로 검색창 닫기 등 이벤트 처리
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                setIsSearchActive(false);
            }
        };

        if (isSearchActive) {
            window.addEventListener('keydown', handleKeyDown);
            // 오버레이 열리면 자동으로 포커스
            setTimeout(() => {
                searchInputRef.current?.focus();
            }, 100);
            // 스크롤 막기
            document.body.style.overflow = 'hidden';
        } else {
            // 스크롤 복구
            document.body.style.overflow = 'unset';
        }

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'unset';
        };
    }, [isSearchActive]);

    const toggleDropdown = (name) => {
        if (openDropdown === name) {
            setOpenDropdown(null);
        } else {
            setOpenDropdown(name);
        }
    };

    const handleSelectOption = (name, option) => {
        const defaultTitles = {
            recruit: '채용형태',
            company: '기업형태'
        };
        const isAll = option === '전체';

        setSelectedFilters(prev => {
            const newFilters = {
                ...prev,
                [name]: isAll ? defaultTitles[name] : option
            };

            const isAllCompany = newFilters.company === '기업형태';
            const isAllRecruit = newFilters.recruit === '채용형태';

            if (isAllCompany && isAllRecruit) {
                setActiveFilter('All');
            } else {
                setActiveFilter('Custom');
            }
            return newFilters;
        });

        setOpenDropdown(null);

        if (onFilterChange) {
            onFilterChange(name, isAll ? 'All' : option);
        }
    };

    const handleAllClick = () => {
        setActiveFilter('All');
        // 'All' 클릭 시 드롭다운 선택 초기화
        setSelectedFilters({
            recruit: '채용형태',
            company: '기업형태'
        });

        // 부모 컴포넌트에 초기화 알림
        if (onFilterChange) {
            onFilterChange('recruit', 'All');
            onFilterChange('company', 'All');
        }
    };

    // All 버튼을 위한 색상 상수
    const ACTIVE_BG = "bg-point";
    const ACTIVE_TEXT = "text-white";
    const INACTIVE_BORDER = "border-point";
    const INACTIVE_TEXT = "text-point";

    // 검색 초기화 핸들러
    const handleClear = (e) => {
        e.stopPropagation(); // 오버레이가 열리지 않도록 이벤트 전파 중단
        setSearchTerm('');
        if (onSearch) {
            onSearch('');
        }
    };

    return (
        <>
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
                        title="기업형태"
                        name="company"
                        options={companyOptions}
                        selectedValue={selectedFilters.company}
                        isOpen={openDropdown === 'company'}
                        onToggle={toggleDropdown}
                        onSelect={handleSelectOption}
                        activeClass={`bg-point text-white border-transparent`}
                        inactiveBorderClass={`border-point`}
                        inactiveTextClass={`text-point`}
                        optionSelectedClass={`font-bold text-point`}
                        optionHoverClass={`hover:text-point hover:bg-gray-50`}
                    />

                    <Dropdown
                        title="채용형태"
                        name="recruit"
                        options={recruitOptions}
                        selectedValue={selectedFilters.recruit}
                        isOpen={openDropdown === 'recruit'}
                        onToggle={toggleDropdown}
                        onSelect={handleSelectOption}
                        activeClass={`bg-point text-white border-transparent`}
                        inactiveBorderClass={`border-point`}
                        inactiveTextClass={`text-point`}
                        optionSelectedClass={`font-bold text-point`}
                        optionHoverClass={`hover:text-point hover:bg-gray-50`}
                    />
                </div>

                {/* 우측: 검색창 (클릭 시 오버레이 트리거) */}
                <div className="relative ml-2">
                    <div
                        className="relative cursor-pointer group"
                        onClick={() => setIsSearchActive(true)}
                    >
                        <input
                            type="text"
                            value={searchTerm} // 검색어 표시
                            readOnly // 입력 방지 (오버레이에서 입력)
                            className="pl-4 pr-10 py-2 w-[240px] border border-point rounded-full text-sm outline-none text-point placeholder-red-300 focus:ring-1 focus:ring-point cursor-pointer bg-white text-center"
                        />
                        {/* 검색어가 있을 때는 X 버튼, 없을 때는 돋보기 아이콘 */}
                        {searchTerm ? (
                            <button
                                onClick={handleClear}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-point p-1 rounded-full hover:bg-gray-100 transition-colors"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        ) : (
                            <button className="absolute right-4 top-1/2 -translate-y-1/2 text-point">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                                </svg>
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* 검색 오버레이 (조건부 렌더링) */}
            {isSearchActive && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center">
                    {/* 배경 (클릭 시 닫힘) */}
                    <div
                        className="absolute inset-0 bg-black/60 backdrop-blur-[2px] transition-opacity"
                        onClick={() => setIsSearchActive(false)}
                    />

                    {/* 검색 입력 영역 */}
                    <div className="relative w-full max-w-3xl px-8 z-10 flex flex-col items-center">
                        <div className="w-full relative group">
                            <input
                                ref={searchInputRef}
                                type="text"
                                onKeyDown={handleSearchSubmit} // 엔터 키 이벤트 핸들러 추가
                                placeholder="검색"
                                className="w-full bg-transparent border-b-2 border-gray-400 focus:border-white text-white text-3xl font-light 
                                           placeholder-gray-400 py-4 px-2 outline-none transition-colors text-center"
                            />
                            {/* 검색 아이콘 */}
                            <button className="absolute right-0 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-white transition-colors p-2">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                                </svg>
                            </button>
                        </div>
                        <p className="text-gray-400 mt-6 text-lg font-light">
                            검색어를 입력하고 Enter를 누르세요.
                        </p>
                    </div>
                </div>
            )}
        </>
    );
};

export default JobFilter;
