import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Dropdown from '../components/common/Dropdown';
import Pagination from '../components/common/Pagination';
import CoverLetterListItem from '../components/features/coverLetters/CoverLetterListItem';
import { getCoverLetters, updateCoverLetterName, deleteCoverLetter, updateCoverLetterStatus } from '../api/coverLetterApi';
import { toast } from 'react-toastify';

const CoverLetterList = () => {
    const navigate = useNavigate();

    // Sort & Filter State
    const [sortOrder, setSortOrder] = useState('마감일순');
    const [statusFilter, setStatusFilter] = useState('전체 상태');
    const [openDropdown, setOpenDropdown] = useState(null); // 'sort' | 'status' | 'item-{id}'

    const [coverLetters, setCoverLetters] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    // Edit State
    const [editingId, setEditingId] = useState(null);
    const [editValue, setEditValue] = useState('');

    // Pagination State
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const SIZE = 5;

    // Helper: Calculate relative time
    const getRelativeTime = (dateString) => {
        if (!dateString) return '-';
        const now = new Date();
        const past = new Date(dateString);
        const diffMS = now - past;
        const diffMins = Math.floor(diffMS / (1000 * 60));
        const diffHours = Math.floor(diffMS / (1000 * 60 * 60));
        const diffDays = Math.floor(diffMS / (1000 * 60 * 60 * 24));

        if (diffMins < 1) return '방금 전';
        if (diffMins < 60) return `${diffMins}분 전`;
        if (diffHours < 24) return `${diffHours}시간 전`;
        if (diffDays < 7) return `${diffDays}일 전`;
        return past.toLocaleDateString();
    };

    // Fetch Data
    const fetchCoverLetters = async () => {
        try {
            setIsLoading(true);
            const sortMap = {
                '마감일순': 'endDateAt',
                '수정일순': 'modifiedAt'
            };
            const statusMap = {
                '작성 중': 'WRITING',
                '작성 완료': 'COMPLETED',
                '합격': 'PASSED',
                '불합격': 'FAILED'
            };

            const params = {
                page: page,
                size: SIZE,
                sortBy: sortMap[sortOrder] || 'endDateAt',
                sortDirection: sortOrder === '마감일순' ? 'asc' : 'desc',
                status: statusMap[statusFilter] || undefined
            };

            const data = await getCoverLetters(params);
            if (data && data.data && data.data.coverLetters) {
                const mappedData = data.data.coverLetters.map(item => {
                    // name: "회사명 - 직무" 형태인 경우 직무만 title로 추출
                    const prefix = `${item.jobPosting.companyName} - `;
                    const titleSuffix = item.name.startsWith(prefix) ? item.name.substring(prefix.length) : item.name;

                    return {
                        id: item.coverLetterId,
                        title: titleSuffix,
                        fullTitle: item.name,
                        company: item.jobPosting.companyName,
                        status: item.status || 'WRITING',
                        lastModified: getRelativeTime(item.modifiedAt),
                        endDate: item.jobPosting.endDate,
                        jobPosting: item.jobPosting // Full object for navigation state
                    };
                });
                setCoverLetters(mappedData);
                setTotalPages(data.data.page?.totalPages || 1);
            }
        } catch (error) {
            console.error("Failed to fetch cover letters:", error);
            // Don't clear state on error, so Mock data persists if API fails
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchCoverLetters();
    }, [page, sortOrder, statusFilter]);

    // Rename Handlers
    const startEditing = (e, item) => {
        e.stopPropagation();
        setEditingId(item.id);
        setEditValue(item.title);
        setOpenDropdown(null);
    };

    const handleRenameSubmit = async (e, id, companyName) => {
        e.preventDefault();
        e.stopPropagation();
        try {
            const newName = `${companyName} - ${editValue}`;
            await updateCoverLetterName(id, newName);

            setCoverLetters(prev => prev.map(item =>
                item.id === id ? { ...item, title: editValue, fullTitle: newName } : item
            ));
            setEditingId(null);
        } catch (error) {
            console.error("Failed to rename:", error);
            toast.error("이름 수정에 실패했습니다.");
            setEditingId(null);
        }
    };

    const handleRenameCancel = (e) => {
        e.stopPropagation();
        setEditingId(null);
    };

    // Delete Handler
    const handleDelete = async (e, id) => {
        e.stopPropagation();
        if (window.confirm("정말로 삭제하시겠습니까?")) {
            try {
                await deleteCoverLetter(id);
                setCoverLetters(prev => prev.filter(item => item.id !== id));
                setOpenDropdown(null);
                toast.success("삭제되었습니다.");
            } catch (error) {
                console.error("Failed to delete:", error);
                toast.error("삭제에 실패했습니다.");
            }
        }
    };

    const handleSortChange = (name, value) => {
        setSortOrder(value);
        setOpenDropdown(null);
    };

    const handleFilterChange = (name, value) => {
        setStatusFilter(value);
        setOpenDropdown(null);
    };

    const toggleDropdown = (name) => {
        setOpenDropdown(prev => prev === name ? null : name);
    };

    const handleStatusChange = async (e, id, newStatus) => {
        try {
            await updateCoverLetterStatus(id, newStatus);
            setCoverLetters(prev => prev.map(item =>
                item.id === id ? { ...item, status: newStatus } : item
            ));
            setOpenDropdown(null);
            toast.success("상태가 변경되었습니다.");
        } catch (error) {
            console.error("Failed to update status:", error);
            toast.error("상태 변경에 실패했습니다.");
        }
    };

    const handleCardClick = (id, item) => {
        if (editingId === id) return;
        navigate(`/cover-letter/write`, { state: { job: item.jobPosting, coverLetterId: id } });
    };

    return (
        <div className="min-h-screen bg-black pb-20 overflow-x-hidden">
            {/* Top Visual Area - Synchronized with AiAnalysisList Style */}
            <div className="w-full max-w-[1440px] mx-auto h-[600px] relative">
                {/* Right Top Text */}
                <div className="absolute right-10 top-16 text-right z-10">
                    <h1 className="text-[40px] font-bold leading-[50px] mb-4 font-['Wix_Madefor_Text'] text-white">
                        자기소개서 작성
                    </h1>
                    <p className="text-[30px] font-normal leading-[38px] opacity-90 font-['Wix_Madefor_Text'] text-white">
                        준비의 모든 시간을 더 편리하고 자유롭게,<br />
                        그리고 그 모든 경험을 더 넓은 세상으로
                    </p>
                </div>

                {/* Decorative Elements - Fluid Responsive Design */}
                <div className="absolute top-[60%] left-0 transform -translate-y-1/2 flex items-center justify-center w-full overflow-hidden"
                    style={{ gap: 'clamp(8px, 2vw, 24px)' }}>

                    {/* if */}
                    <div className="font-normal leading-none font-['Fustat'] text-white shrink-0"
                        style={{ fontSize: 'clamp(40px, 9vw, 130px)' }}>
                        if
                    </div>

                    {/* ( Dog ) */}
                    <div className="flex items-center shrink-0">
                        <span className="font-normal leading-none font-['Fustat'] text-white"
                            style={{ fontSize: 'clamp(40px, 9vw, 130px)' }}>(</span>
                        <div className="flex items-center justify-center"
                            style={{ width: 'clamp(50px, 10vw, 140px)', height: 'clamp(50px, 10vw, 140px)' }}>
                            <img src="/pixel_dog.svg" alt="Baekgu" className="w-full h-full object-contain" />
                        </div>
                        <span className="font-normal leading-none font-['Fustat'] text-white"
                            style={{ fontSize: 'clamp(40px, 9vw, 130px)' }}>)</span>
                    </div>

                    {/* Arrow -> */}
                    <div className="shrink-0 flex items-center"
                        style={{ transform: 'scale(clamp(0.4, 0.07vw, 1))', transformOrigin: 'left' }}>
                        <svg width="103" height="55" viewBox="0 0 103 55" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M8 27.5H93M93 27.5L65 10M93 27.5L65 45" stroke="white" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </div>

                    {/* Earth */}
                    <div className="relative flex items-center justify-center shrink-0"
                        style={{ width: 'clamp(80px, 20vw, 300px)', height: 'clamp(80px, 20vw, 300px)' }}>
                        <img src="/지구.svg" alt="World" className="w-full h-full object-contain" />
                    </div>
                </div>
            </div>

            {/* List Content Section */}
            <div className="max-w-[1080px] mx-auto px-8 relative z-30">
                {/* Section Header & Filters (Positioned at top: 795px roughly) */}
                <div className="flex flex-col md:flex-row justify-between items-end mb-10 gap-4">
                    <div className="flex items-center gap-3">
                        <h2 className="text-[25px] font-bold text-white font-['Noto_Sans']">
                            작성 중인 자기소개서
                        </h2>
                    </div>

                    <div className="flex gap-3">
                        <Dropdown
                            title="전체 상태"
                            name="statusFilter"
                            options={['전체 상태', '작성 중', '작성 완료', '합격', '불합격']}
                            selectedValue={statusFilter}
                            isOpen={openDropdown === 'statusFilter'}
                            onToggle={toggleDropdown}
                            onSelect={handleFilterChange}
                            activeClass="bg-white/10 text-white border-white/20 shadow-sm"
                            inactiveBorderClass="border-white/10"
                            inactiveTextClass="text-black font-medium"
                            hoverClass="hover:bg-gray-100"
                            optionHoverClass="hover:bg-white/5 hover:text-white"
                            optionSelectedClass="font-bold text-white bg-white/10"
                            roundedClass="rounded-[10px]"
                        />
                        <Dropdown
                            title="마감일순"
                            name="sortOrder"
                            options={['마감일순', '수정일순']}
                            selectedValue={sortOrder}
                            isOpen={openDropdown === 'sortOrder'}
                            onToggle={toggleDropdown}
                            onSelect={handleSortChange}
                            activeClass="bg-white/10 text-white border-white/20 shadow-sm"
                            inactiveBorderClass="border-white/10"
                            inactiveTextClass="text-black font-medium"
                            hoverClass="hover:bg-gray-100"
                            optionHoverClass="hover:bg-white/5 hover:text-white"
                            optionSelectedClass="font-bold text-white bg-white/10"
                            roundedClass="rounded-[10px]"
                        />
                    </div>
                </div>

                {/* List Container */}
                <div className="flex flex-col gap-6">
                    {isLoading ? (
                        <div className="flex justify-center items-center py-20">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
                        </div>
                    ) : coverLetters.length === 0 ? (
                        <div className="w-full h-[200px] flex flex-col items-center justify-center text-gray-500 border border-gray-800 rounded-lg">
                            <p className="text-lg text-gray-400">작성된 자기소개서가 없습니다.</p>
                            <button
                                onClick={() => navigate('/job-postings')}
                                className="mt-4 text-sm font-bold text-primary hover:underline"
                            >
                                공고 보러가기 →
                            </button>
                        </div>
                    ) : (
                        coverLetters.map((item) => (
                            <CoverLetterListItem
                                key={item.id}
                                item={item}
                                editingId={editingId}
                                editValue={editValue}
                                setEditValue={setEditValue}
                                startEditing={startEditing}
                                handleRenameSubmit={handleRenameSubmit}
                                handleCardClick={handleCardClick}
                                handleStatusChange={handleStatusChange}
                                handleDelete={handleDelete}
                                openDropdown={openDropdown}
                                onToggleDropdown={toggleDropdown}
                            // Dark 모드 테스쳐를 위해 스타일링된 아이템
                            />
                        ))
                    )}
                </div>

                {/* Pagination (Black Theme) */}
                <div className="mt-12 flex justify-center">
                    <Pagination
                        page={page}
                        totalPages={totalPages}
                        onPageChange={setPage}
                    />
                </div>
            </div>
        </div>
    );
};

export default CoverLetterList;
