import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Pagination from '../components/common/Pagination';
import { getAiAnalysisList, deleteAiAnalysis, updateAiAnalysisName } from '../api/aiApi';
import { toast } from 'react-toastify';
import AnalysisListItem from '../components/features/ai-analysis/AnalysisListItem';
import EditReportModal from '../components/features/ai-analysis/EditReportModal';
import PageHero from '../components/common/PageHero';
import useModalStore from '../store/useModalStore';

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
    const { openConfirm } = useModalStore();
    const [page, setPage] = useState(0);
    const ITEMS_PER_PAGE = 10;

    const [reports, setReports] = useState([]);
    const [totalPages, setTotalPages] = useState(0);
    const [totalCount, setTotalCount] = useState(0);
    const [loading, setLoading] = useState(false);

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
        openConfirm({
            title: "리포트 삭제",
            message: "정말 이 리포트를 삭제하시겠습니까?",
            onConfirm: async () => {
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
        });
    };

    // 네비게이션 핸들러
    const handleNavigate = (id, title) => {
        navigate(`/ai-reports/${id}`, { state: { reportTitle: title } });
    };

    return (
        <div className="w-full min-h-screen bg-black text-white font-sans overflow-x-hidden relative pb-20">

            {/* 상단 비주얼 영역 */}
            <PageHero
                title="리포트 분석"
                description={`준비의 모든 시간을 더 편리하고 자유롭게,\n그리고 그 모든 경험을 더 넓은 세상으로`}
                cloudImage="/bluecloud.svg"
            />

            <style>{`
                @keyframes glow {
                    0% { box-shadow: 0 0 10px rgba(255, 255, 255, 0.3); border-color: rgba(255, 255, 255, 0.1); }
                    50% { box-shadow: 0 0 25px rgba(255, 255, 255, 0.5), 0 0 12px rgba(219, 240, 109, 0.4); border-color: rgba(219, 240, 109, 0.5); }
                    100% { box-shadow: 0 0 10px rgba(255, 255, 255, 0.3); border-color: rgba(255, 255, 255, 0.1); }
                }
            `}</style>

            {/* 분석하러 가기 버튼 (Home 스타일 + Glow Effect) */}
            <div className="flex justify-center -mt-8 mb-14 relative z-40 animate-fly-in-delay">
                <div
                    onClick={() => navigate('/ai-reports/select-repo')}
                    style={{
                        width: '180px',
                        height: '50px',
                        background: '#FFFFFF',
                        borderRadius: '50px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        animation: 'glow 4s infinite ease-in-out',
                        border: '1px solid transparent',
                        transition: 'transform 0.3s ease-out, box-shadow 0.3s ease-out, border-color 0.3s ease-out'
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'scale(1.05)';
                        e.currentTarget.style.animation = 'none';
                        e.currentTarget.style.boxShadow = '0 0 30px rgba(219, 240, 109, 0.5), 0 0 15px rgba(255, 255, 255, 0.6)';
                        e.currentTarget.style.borderColor = '#DBF06D';
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'scale(1)';
                        e.currentTarget.style.animation = 'glow 4s infinite ease-in-out';
                        e.currentTarget.style.borderColor = 'transparent';
                    }}
                >
                    <div style={{
                        width: '100%',
                        height: '100%',
                        background: '#FFFFFF',
                        borderRadius: '50px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}>
                        <span style={{
                            fontFamily: "'Wix Madefor Text', 'Noto Sans', sans-serif",
                            fontStyle: 'normal',
                            fontWeight: 700,
                            fontSize: '18px',
                            lineHeight: '1.2',
                            color: '#000000',
                            letterSpacing: '0.05em'
                        }}>
                            분석하러 가기
                        </span>
                    </div>
                </div>
            </div>

            {/* 리포트 목록 영역 - 히어로 섹션 하단에 위치하도록 정렬 */}
            <div className="max-w-[1080px] mx-auto px-8 relative z-30 mt-0">
                {/* Section Header */}
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-[20px] font-bold text-white font-['Wix_Madefor_Text']">
                        분석 리포트 목록 <span className="ml-1 text-[16px] font-normal opacity-70">({totalCount})</span>
                    </h2>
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
                                return (
                                    <AnalysisListItem
                                        key={report.id}
                                        report={report}
                                        color={bgColor}
                                        onNavigate={handleNavigate}
                                        onEdit={openEditModal}
                                        onDelete={handleDelete}
                                    />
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
