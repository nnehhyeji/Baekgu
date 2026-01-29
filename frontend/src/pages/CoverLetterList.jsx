import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Dropdown from '../components/common/Dropdown';
import Pagination from '../components/common/Pagination';
import CoverLetterListItem from '../components/features/coverLetters/CoverLetterListItem';
import { getCoverLetters, updateCoverLetterName, deleteCoverLetter } from '../api/coverLetterApi';

const MOCK_COVER_LETTERS = [
    {
        id: 1,
        title: '신세계 프라퍼티 - MD/Leasing',
        company: '신세계 프라퍼티',
        status: 'WRITING',
        lastModified: '2시간 전',
        endDate: '2026-02-15'
    },
    {
        id: 2,
        title: '네이버클라우드 - 클라우드 지원사업',
        company: '네이버클라우드',
        status: 'COMPLETED',
        lastModified: '1일 전',
        endDate: '2026-02-20'
    },
    {
        id: 3,
        title: '한국조폐공사(KOMSCO) - ICT_ICT',
        company: '한국조폐공사',
        status: 'PASSED',
        lastModified: '1일 전',
        endDate: '2026-03-01'
    },
    {
        id: 4,
        title: '네이버클라우드 - 클라우드 지원사업',
        company: '네이버클라우드',
        status: 'FAILED',
        lastModified: '3일 전',
        endDate: '2026-01-20'
    },
    {
        id: 5,
        title: '한국조폐공사(KOMSCO) - ICT_ICT',
        company: '한국조폐공사',
        status: 'WRITING',
        lastModified: '5일 전',
        endDate: '2026-02-10'
    },
];

const CoverLetterList = () => {
    const navigate = useNavigate();

    // Sort & Filter State
    const [sortOrder, setSortOrder] = useState('마감일순');
    const [statusFilter, setStatusFilter] = useState('전체 상태');
    const [openDropdown, setOpenDropdown] = useState(null); // 'sort' | 'status' | 'item-{id}'

    const [coverLetters, setCoverLetters] = useState(MOCK_COVER_LETTERS);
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
            const params = {
                page: page,
                size: SIZE,
                sortBy: sortMap[sortOrder] || 'endDateAt',
                sortDirection: 'desc'
            };

            const data = await getCoverLetters(params);
            if (data && data.data && data.data.coverLetters) {
                const mappedData = data.data.coverLetters.map(item => {
                    const prefix = `${item.jobPosting.companyName} - `;
                    const titleSuffix = item.name.startsWith(prefix) ? item.name.substring(prefix.length) : item.name;

                    return {
                        id: item.id,
                        title: titleSuffix,
                        fullTitle: item.name,
                        company: item.jobPosting.companyName,
                        status: item.status || 'WRITING',
                        lastModified: getRelativeTime(item.modifiedAt),
                        endDate: item.jobPosting.endDate
                    };
                });
                setCoverLetters(mappedData);
                // setTotalPages(data.data.totalPages || 1); // Enable when backend sends totalPages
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
    }, [page, sortOrder]);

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
            alert("이름 수정에 실패했습니다.");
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
            } catch (error) {
                console.error("Failed to delete:", error);
                alert("삭제에 실패했습니다.");
            }
        }
    };

    // Filter Logic
    const getFilteredAndSortedLetters = () => {
        let result = [...coverLetters];

        // 1. Status Filter
        if (statusFilter !== '전체 상태') {
            const statusMap = {
                '작성 중': 'WRITING',
                '작성 완료': 'COMPLETED',
                '합격': 'PASSED',
                '불합격': 'FAILED'
            };
            const targetStatus = statusMap[statusFilter];
            if (targetStatus) {
                result = result.filter(item => item.status === targetStatus);
            }
        }

        // 2. Sorting
        result.sort((a, b) => {
            if (sortOrder === '마감일순') {
                return 0; // Mock data logic
            } else if (sortOrder === '수정일순') {
                return 0; // Mock data logic
            }
            return 0;
        });

        return result;
    };

    const displayCoverLetters = getFilteredAndSortedLetters();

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

    const handleStatusChange = (e, id, newStatus) => {
        setCoverLetters(prev => prev.map(item =>
            item.id === id ? { ...item, status: newStatus } : item
        ));
        setOpenDropdown(null);
    };

    const handleCardClick = (id) => {
        if (editingId === id) return;
        navigate(`/cover-letter/write`, { state: { id } });
    };

    return (
        <div className="min-h-screen bg-[#FBFAF6] pb-20">
            {/* Hero Section */}
            <div className="w-full py-16 px-8 mb-8 border-b border-gray-100 bg-white">
                <div className="max-w-[1400px] mx-auto">
                    <h1 className="text-3xl font-serif font-bold text-gray-900 mb-3">
                        Baekgu AI 자기소개서
                    </h1>
                    <p className="text-xl text-gray-700">
                        준비의 모든 시간을 더 편리하고 자유롭게, 그리고 그 모든 경험을 더 넓은 세상으로.
                    </p>
                </div>
            </div>

            <div className="max-w-[1080px] mx-auto px-8 relative">
                {/* Section Header */}
                <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
                    <div className="flex items-center gap-3">
                        <div className="w-[59px] h-[63px] bg-[#CCD08F] rounded-[5px] border-[0.5px] border-black/15 flex items-center justify-center scale-y-[-1]">
                            <svg className="w-6 h-6 text-black scale-y-[-1]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 font-['Noto_Sans']">작성 중인 자기소개서</h2>
                    </div>

                    <div className="flex gap-2 z-20">
                        <Dropdown
                            title="전체 상태"
                            name="statusFilter"
                            options={['전체 상태', '작성 중', '작성 완료', '합격', '불합격']}
                            selectedValue={statusFilter}
                            isOpen={openDropdown === 'statusFilter'}
                            onToggle={toggleDropdown}
                            onSelect={handleFilterChange}
                        />
                        <Dropdown
                            title="마감일순"
                            name="sortOrder"
                            options={['마감일순', '수정일순']}
                            selectedValue={sortOrder}
                            isOpen={openDropdown === 'sortOrder'}
                            onToggle={toggleDropdown}
                            onSelect={handleSortChange}
                        />
                    </div>
                </div>

                {/* List Container */}
                <div className="flex flex-col gap-4">
                    {displayCoverLetters.length === 0 && !isLoading ? (
                        <div className="w-full text-center py-20 text-gray-500 font-['Noto_Sans']">
                            <p>작성된 자기소개서가 없습니다.</p>
                        </div>
                    ) : (
                        displayCoverLetters.map((item) => (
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
                            />
                        ))
                    )}
                </div>

                {/* Simplified Dynamic Pagination */}
                <Pagination
                    page={page}
                    totalPages={totalPages}
                    onPageChange={setPage}
                />
            </div>
        </div>
    );
};

export default CoverLetterList;



