import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Pagination from '../components/common/Pagination';
import { getAiAnalysisList, deleteAiAnalysis, updateAiAnalysisName } from '../api/aiApi';
import { toast } from 'react-toastify';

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

    // 수정 핸들러
    const handleEdit = async (id, currentTitle) => {
        const newTitle = prompt("수정할 리포트 이름을 입력하세요:", currentTitle);
        if (newTitle === null) return;
        if (!newTitle.trim()) {
            toast.warning("이름을 입력해주세요.");
            return;
        }

        try {
            await updateAiAnalysisName(id, newTitle);
            setReports(reports.map(report =>
                report.id === id ? { ...report, title: newTitle } : report
            ));
            toast.success("리포트 이름이 수정되었습니다.");
        } catch (error) {
            console.error("이름 수정 실패:", error);
            toast.error("리포트 이름 수정에 실패했습니다.");
        }
    };

    const handleDelete = async (id) => {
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

    return (
        <div className="w-full min-h-screen bg-black text-white font-sans overflow-x-hidden relative">

            {/* 상단 비주얼 영역 */}
            {/* 높이를 600px로 늘려서 상단 텍스트와 비주얼 사이 거리 확보 */}
            <div className="w-full max-w-[1440px] mx-auto h-[600px] relative">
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

                {/* 중앙 그래픽 영역 */}
                {/* 왼쪽 정렬 및 위치 조정: top-[60%]로 내려서 텍스트와 겹치지 않게 함, pl-[15%]로 왼쪽 배치 */}
                <div className="absolute top-[60%] left-0 transform -translate-y-1/2 flex items-center justify-start gap-4 w-full pl-[12%]">

                    {/* if */}
                    <div className="text-[130px] font-normal leading-[185px] font-['Fustat']">if</div>

                    {/* ( Dog ) */}
                    <div className="flex items-center mx-4">
                        <span className="text-[130px] font-normal leading-[185px] font-['Fustat']">(</span>
                        <div className="w-[140px] h-[140px] mx-0 flex items-center justify-center">
                            <img src="/pixel_dog.svg" alt="Baekgu" className="w-full h-full object-contain" />
                        </div>
                        <span className="text-[130px] font-normal leading-[185px] font-['Fustat']">)</span>
                    </div>

                    {/* 화살표 -> */}
                    <div className="mx-4">
                        <svg width="103" height="55" viewBox="0 0 103 55" fill="none" xmlns="http://www.w3.org/2000/svg">
                            {/* round로 변경하여 뾰족함 제거 */}
                            <path d="M8 27.5H93M93 27.5L65 10M93 27.5L65 45" stroke="white" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </div>

                    {/* Earth & Get Started */}
                    <div className="relative w-[300px] h-[300px] flex items-center justify-center group cursor-pointer" onClick={() => navigate('/ai-reports/select-repo')}>
                        <img src="/지구.svg" alt="World" className="w-full h-full object-contain transition-transform duration-700 group-hover:rotate-12" />

                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <div className="bg-[#EAECC6] text-black font-['Wix_Madefor_Text'] font-bold text-[14px] px-4 py-1 rounded-xl shadow-lg border border-transparent hover:scale-105 transition-all whitespace-nowrap pointer-events-auto">
                                Get Started
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* 리포트 목록 영역 */}
            <div className="w-full max-w-[1100px] mx-auto px-8 pb-20">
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
                                        onClick={() => navigate(`/ai-reports/${report.id}`, { state: { reportTitle: report.title } })}
                                        className="w-full aspect-[185/241] p-5 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-2 hover:shadow-xl cursor-pointer"
                                        style={{ backgroundColor: bgColor }}
                                    >
                                        <div className={`mt-4 text-left ${textColor} font-light text-[22px] leading-tight line-clamp-3 break-keep mb-auto`}>
                                            {report.title || '분석 리포트'}
                                        </div>

                                        <div className="w-full flex items-end justify-between gap-2">
                                            <button
                                                onClick={(e) => { e.stopPropagation(); navigate(`/ai-reports/${report.id}`, { state: { reportTitle: report.title } }); }}
                                                className="flex-shrink-0 px-3 py-1.5 rounded-full text-[10px] font-normal tracking-wide transition-opacity hover:opacity-90 flex items-center justify-center shadow-md font-['Wix_Madefor_Text'] whitespace-nowrap"
                                                style={{ backgroundColor: btnBg, color: btnText }}
                                            >
                                                분석 확인하기
                                            </button>

                                            <div className={`flex items-center gap-1 text-[11px] opacity-70 mb-1 flex-shrink-0 border-b-[0.5px] ${isDark ? 'border-white' : 'border-gray-900'} pb-0.5`}>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleEdit(report.id, report.title); }}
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
        </div>
    );
};

export default AiAnalysisList;
