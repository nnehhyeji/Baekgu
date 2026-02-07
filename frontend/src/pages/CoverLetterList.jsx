import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Dropdown from '../components/common/Dropdown';
import Pagination from '../components/common/Pagination';
import CoverLetterListItem from '../components/features/coverLetters/CoverLetterListItem';
import { getCoverLetters, updateCoverLetterName, deleteCoverLetter, updateCoverLetterStatus } from '../api/coverLetterApi';
import { toast } from 'react-toastify';

const CARD_COLORS = [
    '#FFF8F3', // 아이보리색
];

// 어두운 배경색 목록 정의 (추후 색상 추가 시 활용)
const DARK_COLORS = ['#3F3D56', '#1A4D49', '#1E1E1E', '#000000'];

const CoverLetterList = () => {
    const navigate = useNavigate();

    // Sort & Filter State
    const [sortOrder, setSortOrder] = useState('마감일순');
    const [statusFilter, setStatusFilter] = useState('전체 상태');
    const [openDropdown, setOpenDropdown] = useState(null); // 'sort' | 'status' | 'item-{id}'

    const [coverLetters, setCoverLetters] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [totalCount, setTotalCount] = useState(0);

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
                setTotalCount(data.data.page?.totalElements || 0);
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
            {/* Top Visual Area */}
            {/* Top Visual Area */}
            <div className="w-full bg-black flex justify-center items-center overflow-hidden mt-8 mb-4">
                <div className="relative w-[1440px] h-[430px] shrink-0 origin-top transform md:scale-[0.8] sm:scale-[0.5] scale-[0.45] flex items-center justify-between px-[210px]">
                    {/* Left: IF Logo */}
                    <div className="flex-shrink-0 z-20 relative">
                        <img src="/IF.svg" alt="IF Logo" className="w-[225px] object-contain" />
                    </div>

                    {/* Center: Cloud */}
                    <div className="absolute left-[43%] top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center animate-fly-in">
                        <div className="relative w-[500px] h-[500px] flex items-center justify-center">
                            {/* Cloud - z-index 0 */}
                            <img src="/pinkcloud.svg" alt="Cloud" className="absolute w-[315px] object-contain z-0" />
                        </div>
                    </div>

                    {/* Right: Text */}
                    <div className="text-right z-10 animate-fly-in-delay">
                        <h1 className="text-[40px] font-bold leading-tight mb-4 font-['Wix_Madefor_Text'] text-white">
                            자기소개서 작성
                        </h1>
                        <p className="text-[24px] font-bold leading-normal font-['Wix_Madefor_Text'] text-white opacity-90">
                            준비의 모든 시간을 더 편리하고 자유롭게,<br />
                            그리고 그 모든 경험을 더 넓은 세상으로
                        </p>
                    </div>
                </div>
            </div>

            {/* List Content Section */}
            <div className="max-w-[1080px] mx-auto px-8 relative z-30 mt-0">
                {/* Section Header & Filters (Positioned at top: 795px roughly) */}
                <div className="flex flex-col md:flex-row justify-between items-end mb-6 gap-4">
                    <div className="flex items-center gap-3">
                        <h2 className="text-[20px] font-bold text-white font-['Wix_Madefor_Text']">
                            작성 중인 자기소개서 <span className="ml-1 text-[16px] font-normal opacity-70">({totalCount})</span>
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
                            activeClass="bg-brand-lime text-black border-transparent"
                            inactiveBorderClass="border-brand-lime"
                            inactiveTextClass="text-brand-lime bg-black"
                            optionSelectedClass="font-bold text-brand-lime"
                            optionHoverClass="hover:text-black hover:bg-brand-lime"
                            hoverClass="hover:bg-brand-lime hover:text-black"
                            roundedClass="rounded-full"
                        />
                        <Dropdown
                            title="마감일순"
                            name="sortOrder"
                            options={['마감일순', '수정일순']}
                            selectedValue={sortOrder}
                            isOpen={openDropdown === 'sortOrder'}
                            onToggle={toggleDropdown}
                            onSelect={handleSortChange}
                            activeClass="bg-brand-lime text-black border-transparent"
                            inactiveBorderClass="border-brand-lime"
                            inactiveTextClass="text-brand-lime bg-black"
                            optionSelectedClass="font-bold text-brand-lime"
                            optionHoverClass="hover:text-black hover:bg-brand-lime"
                            hoverClass="hover:bg-brand-lime hover:text-black"
                            roundedClass="rounded-full"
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
                        coverLetters.map((item, index) => {
                            const bgColor = CARD_COLORS[index % CARD_COLORS.length];
                            // 배경색이 DARK_COLORS에 포함되면 isDark = true
                            const isDark = DARK_COLORS.includes(bgColor);

                            return (
                                <CoverLetterListItem
                                    key={item.id}
                                    item={item}
                                    bgColor={bgColor}
                                    isDark={isDark}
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
                                />
                            );
                        })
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
