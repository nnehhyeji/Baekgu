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
            } else {
                setReports([]);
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
        <div className="w-full min-h-screen bg-black text-white font-sans overflow-x-hidden relative">

            {/* 상단 비주얼 영역 */}
            <div className="w-full max-w-[1440px] mx-auto h-[450px] relative">
                {/* 우측 상단 텍스트 */}
                <div className="absolute right-10 top-16 text-right z-10">
                    <h1 className="text-[40px] font-bold leading-[50px] mb-4 font-['Wix_Madefor_Text']">
                        리포트 분석
                    </h1>
                    <p className="text-[30px] font-normal leading-[38px] opacity-90 font-['Wix_Madefor_Text']">
                        준비의 모든 시간을 더 편리하고 자유롭게,<br />
                        그리고 그 모든 경험을 더 넓은 세상으로
                    </p>
                </div>

                {/* 왼쪽 그래픽 영역 - if ( dog ) 화살표, Earth와 겹치지 않도록 max-w 제한 */}
                <div className="absolute top-[72%] left-0 transform -translate-y-1/2 flex items-center justify-start gap-2 max-w-[500px] pl-[2%]">

                    {/* if */}
                    <div className="text-[130px] font-normal leading-[185px] font-['Fustat']">if</div>

                    {/* ( Dog ) */}
                    <div className="flex items-center mx-2 -space-x-8">
                        <span className="text-[130px] font-normal leading-[185px] font-['Fustat']">(</span>
                        <div className="w-[180px] h-[180px] flex items-center justify-center flex-shrink-0">
                            <img src="/pixel_dog.svg" alt="Baekgu" className="w-full h-full object-contain" />
                        </div>
                        <span className="text-[130px] font-normal leading-[185px] font-['Fustat']">)</span>
                    </div>

                </div>

                {/* 화살표 아이콘 - absolute 배치 및 흰색 테두리 */}
                <div
                    className="absolute border-[10px] border-white flex items-center justify-center overflow-hidden"
                    style={{
                        left: '34.38%',
                        right: '58.47%',
                        top: '32.42%',
                        bottom: '60.8%'
                    }}
                >
                    <svg className="w-full h-full object-contain" viewBox="-5 -5 130 65" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M8 27.5H93M93 27.5L65 10M93 27.5L65 45" stroke="white" strokeWidth="8" strokeLinecap="butt" strokeLinejoin="miter" />
                    </svg>
                </div>

                {/* Earth & Get Started - 페이지 정중앙 */}
                <div className="absolute top-[72%] left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] flex items-center justify-center group cursor-pointer" onClick={() => navigate('/ai-reports/select-repo')}>
                    <img src="/지구.svg" alt="World" className="w-full h-full object-contain transition-transform duration-300 ease-out group-hover:rotate-12" />

                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="bg-[#EAECC6] text-black font-['Wix_Madefor_Text'] font-bold text-[14px] px-4 py-1 rounded-xl shadow-lg border border-transparent group-hover:ring-2 group-hover:ring-[#DBF06D] group-hover:shadow-[0_0_12px_rgba(219,240,109,0.6)] group-hover:scale-105 transition-all duration-300 ease-out whitespace-nowrap pointer-events-auto">
                            Get Started
                        </div>
                    </div>
                </div>
            </div>

            {/* 리포트 목록 영역 - 스크롤 없이 일부 노출되도록 여백 축소 */}
            <div className="w-full max-w-[1100px] mx-auto px-8 pb-20 -mt-8">
                <h2 className="text-[20px] font-normal font-['Wix_Madefor_Text'] mb-6">분석 리포트 목록</h2>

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

                                            <div className={`flex items-center gap-1 text-[11px] opacity-70 mb-1 flex-shrink-0 border-b-[0.5px] ${isDark ? 'border-white' : 'border-gray-900'} pb-0.5`}>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); openEditModal(report.id, report.title); }}
                                                    className={`${textColor} font-normal font-['Wix_Madefor_Text'] whitespace-nowrap hover:font-medium`}
                                                >
                                                    수정
                                                </button>
                                                <span className={`${textColor}`}>/</span>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleDelete(report.id); }}
                                                    className={`${textColor} font-normal font-['Wix_Madefor_Text'] whitespace-nowrap hover:font-medium`}
                                                >
                                                    삭제
                                                </button>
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
