import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Pagination from '../components/common/Pagination';
import { getAiAnalysisList, deleteAiAnalysis, updateAiAnalysisName } from '../api/aiApi';
import { toast } from 'react-toastify';
import AnalysisListItem from '../components/features/ai-analysis/AnalysisListItem';
import EditReportModal from '../components/features/ai-analysis/EditReportModal';

const CARD_COLORS = [
    '#FFF9C4', // 연한 노랑
    '#3F3D56', // 남색
    '#FFB6C1', // 분홍
    '#1A4D49', // 짙은 초록
    '#A8B8FF', // 연한 파랑
    '#E8D5C4', // 베이지
    '#FF6B6B', // 주황
    '#8FBC8F', // 쑥색
    '#D3D3D3', // 회색
    '#C19A6B'  // 갈색
];

const AiAnalysisList = () => {
    const navigate = useNavigate();
    const [page, setPage] = useState(0);
    const ITEMS_PER_PAGE = 10;

    const [reports, setReports] = useState([]);
    const [totalPages, setTotalPages] = useState(0);
    const [totalCount, setTotalCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [openMenuId, setOpenMenuId] = useState(null);

    // Edit Modal State
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingReport, setEditingReport] = useState(null);

    // 목록 조회
    const fetchReports = async (currentPage) => {
        try {
            setLoading(true);
            const data = await getAiAnalysisList(currentPage, ITEMS_PER_PAGE);

            if (data?.data?.customUserReports) {
                const mappedReports = data.data.customUserReports.map(report => ({
                    id: report.id,
                    title: report.customUserReportName,
                    date: report.createdAt ? report.createdAt.split('T')[0] : '', // YYYY-MM-DD
                    time: report.createdAt ? report.createdAt.split('T')[1].substring(0, 8) : '' // HH:mm:ss
                }));
                setReports(mappedReports);
                setTotalPages(data.data.pageInfo.totalPages || 1);
                setTotalCount(data.data.pageInfo.totalElements || 0);
            } else {
                setReports([]);
                setTotalCount(0);
            }
        } catch (error) {
            console.error("리포트 목록 조회 실패:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReports(page);
    }, [page]);

    // 수정 버튼 클릭 핸들러
    const openEditModal = (id, currentTitle) => {
        setEditingReport({ id, title: currentTitle });
        setIsEditModalOpen(true);
    };

    // 수정 완료 핸들러 (API 호출)
    const handleUpdateName = async (newTitle) => {
        if (!editingReport) return;

        try {
            await updateAiAnalysisName(editingReport.id, newTitle);
            setReports(reports.map(report =>
                report.id === editingReport.id ? { ...report, title: newTitle } : report
            ));
            toast.success("리포트 이름이 수정되었습니다.");
            setIsEditModalOpen(false);
            setEditingReport(null);
        } catch (error) {
            console.error("이름 수정 실패:", error);
            toast.error("리포트 이름 수정에 실패했습니다.");
        }
    };

    const handleDelete = async (id) => {
        // 여기는 간단하게 confirm 유지하거나, 추후 ConfirmModal로 변경 가능
        if (window.confirm('정말 이 리포트를 삭제하시겠습니까?')) {
            try {
                await deleteAiAnalysis(id);
                toast.success("리포트가 삭제되었습니다.");

                if (reports.length === 1 && page > 0) {
                    setPage(page - 1);
                } else {
                    fetchReports(page);
                }
            } catch (error) {
                console.error("삭제 실패:", error);
                toast.error("삭제에 실패했습니다.");
            }
        }
    };

    // 네비게이션 핸들러
    const handleNavigate = (id, title) => {
        navigate(`/ai-reports/${id}`, { state: { reportTitle: title } });
    };

    return (
        <div className="w-full min-h-screen bg-black text-white font-sans overflow-x-hidden relative pb-20">

            {/* 상단 비주얼 영역 */}
            <div className="w-full bg-black flex justify-center items-center overflow-hidden mt-8 mb-4">
                <div className="relative w-[1440px] h-[430px] shrink-0 origin-top transform md:scale-[0.8] sm:scale-[0.5] scale-[0.45] flex items-center justify-between px-[210px]">
                    {/* Left: IF Logo */}
                    <div className="flex-shrink-0 z-20 relative">
                        <img src="/IF.svg" alt="IF Logo" className="w-[225px] object-contain" />
                    </div>

                    {/* Center: Blue Cloud */}
                    <div className="absolute left-[43%] top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center animate-fly-in">
                        <div className="relative w-[500px] h-[500px] flex items-center justify-center">
                            {/* Cloud - z-index 0 */}
                            <img src="/bluecloud.svg" alt="Cloud" className="absolute w-[315px] object-contain z-0" />
                        </div>
                    </div>

                    {/* Right: Text */}
                    <div className="text-right z-10 animate-fly-in-delay">
                        <h1 className="text-[40px] font-bold leading-tight mb-4 font-['Wix_Madefor_Text'] text-white">
                            리포트 분석
                        </h1>
                        <p className="text-[24px] font-bold leading-normal font-['Wix_Madefor_Text'] text-white opacity-90">
                            준비의 모든 시간을 더 편리하고 자유롭게,<br />
                            그리고 그 모든 경험을 더 넓은 세상으로
                        </p>
                    </div>
                </div>
            </div>

            {/* 리포트 목록 영역 - 히어로 섹션 하단에 위치하도록 정렬 */}
            <div className="max-w-[1080px] mx-auto px-8 relative z-30 mt-0">
                {/* Section Header */}
                <div className="flex flex-col md:flex-row justify-between items-end mb-6 gap-4">
                    <div className="flex items-center gap-3">
                        <h2 className="text-[20px] font-bold text-white font-['Wix_Madefor_Text']">
                            분석 리포트 목록 <span className="ml-1 text-[16px] font-normal opacity-70">({totalCount})</span>
                        </h2>
                    </div>

                    <button
                        onClick={() => navigate('/ai-reports/select-repo')}
                        className="bg-white text-black font-bold font-['Wix_Madefor_Text'] px-6 py-2 rounded-2xl text-[15px] hover:bg-gray-100 transition-colors shadow-md transform hover:scale-105 duration-200"
                    >
                        분석하러 가기
                    </button>
                </div>

                {loading ? (
                    <div className="w-full h-[300px] flex items-center justify-center text-gray-400">
                        Loading...
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-x-5 gap-y-10 justify-items-center">
                        {reports.length > 0 ? (
                            reports.map((report, index) => {
                                const bgColor = CARD_COLORS[index % CARD_COLORS.length];
                                const isDark = ['#3F3D56', '#1A4D49'].includes(bgColor);
                                const textColor = isDark ? 'text-white' : 'text-gray-900';
                                const btnBg = '#1A1A1A';
                                const btnText = '#FFFFFF';

                                return (
                                    <div
                                        key={report.id}
                                        onClick={() => handleNavigate(report.id, report.title)}
                                        className="w-full aspect-[185/241] p-5 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-2 hover:shadow-xl cursor-pointer"
                                        style={{ backgroundColor: bgColor }}
                                    >
                                        <div className={`mt-4 text-left ${textColor} font-light text-[22px] leading-tight line-clamp-3 break-keep mb-auto`}>
                                            {report.title || '분석 리포트'}
                                        </div>

                                        <div className="w-full flex items-end justify-between gap-2">
                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleNavigate(report.id, report.title); }}
                                                className="flex-shrink-0 px-3 py-1.5 rounded-full text-[10px] font-normal tracking-wide transition-opacity hover:opacity-90 flex items-center justify-center shadow-md font-['Wix_Madefor_Text'] whitespace-nowrap"
                                                style={{ backgroundColor: btnBg, color: btnText }}
                                            >
                                                분석 확인하기
                                            </button>

                                            <div className="relative">
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setOpenMenuId(openMenuId === report.id ? null : report.id);
                                                    }}
                                                    className={`p-1.5 rounded-full hover:bg-white/10 transition-colors ${textColor}`}
                                                >
                                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="transform rotate-90">
                                                        <path d="M12 13C12.5523 13 13 12.5523 13 12C13 11.4477 12.5523 11 12 11C11.4477 11 11 11.4477 11 12C11 12.5523 11.4477 13 12 13Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                        <path d="M19 13C19.5523 13 20 12.5523 20 12C20 11.4477 19.5523 11 19 11C18.4477 11 18 11.4477 18 12C18 12.5523 18.4477 13 19 13Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                        <path d="M5 13C5.5523 13 6 12.5523 6 12C6 11.4477 5.5523 11 5 11C4.4477 11 4 11.4477 4 12C4 12.5523 4.4477 13 5 13Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                    </svg>
                                                </button>

                                                {/* Dropdown Menu */}
                                                {openMenuId === report.id && (
                                                    <>
                                                        {/* Backdrop to close menu when clicking outside */}
                                                        <div
                                                            className="fixed inset-0 z-40 cursor-default"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setOpenMenuId(null);
                                                            }}
                                                        />
                                                        <div className="absolute bottom-full right-0 mb-2 w-[100px] bg-white rounded-lg shadow-xl z-50 overflow-hidden py-1 animate-fadeIn">
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    openEditModal(report.id, report.title);
                                                                    setOpenMenuId(null);
                                                                }}
                                                                className="w-full text-left px-4 py-2.5 text-[13px] text-gray-700 hover:bg-gray-50 font-['Wix_Madefor_Text'] transition-colors"
                                                            >
                                                                이름 수정
                                                            </button>
                                                            <div className="h-[1px] bg-gray-100 mx-2"></div>
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleDelete(report.id);
                                                                    setOpenMenuId(null);
                                                                }}
                                                                className="w-full text-left px-4 py-2.5 text-[13px] text-red-500 hover:bg-red-50 font-['Wix_Madefor_Text'] transition-colors"
                                                            >
                                                                삭제
                                                            </button>
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="col-span-full h-[200px] flex items-center justify-center text-gray-500 border border-gray-800 rounded-lg w-full">
                                생성된 분석 리포트가 없습니다.
                            </div>
                        )}
                    </div>
                )}

                <div className="mt-12 flex justify-center">
                    {totalPages > 0 && (
                        <Pagination
                            page={page}
                            totalPages={totalPages}
                            onPageChange={setPage}
                            className="text-white"
                        />
                    )}
                </div>
            </div>

            {/* 수정 모달 */}
            <EditReportModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                onSubmit={handleUpdateName}
                initialTitle={editingReport?.title}
            />
        </div>
    );
};

export default AiAnalysisList;
