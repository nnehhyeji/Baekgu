import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import AnalysisListItem from '../components/features/ai-analysis/AnalysisListItem';
import Pagination from '../components/common/Pagination';
import Button from '../components/common/Button';
import { getAiAnalysisList, deleteAiAnalysis, updateAiAnalysisName } from '../api/aiApi';
import { toast } from 'react-toastify';

const AiAnalysisList = () => {
    const navigate = useNavigate();
    const [page, setPage] = useState(0);
    const ITEMS_PER_PAGE = 5;

    const [reports, setReports] = useState([]);
    const [totalPages, setTotalPages] = useState(0);
    const [loading, setLoading] = useState(false);

    // 목록 조회
    const fetchReports = async (currentPage) => {
        try {
            setLoading(true);
            const data = await getAiAnalysisList(currentPage, ITEMS_PER_PAGE);
            // API 구조: { pageInfo: {...}, customUserReports: [...] } (data.data 안에 있음)
            // 하지만 aiApi.js에서 response.data를 리턴했으므로 여기서 data.data를 봐야 함? 
            // 아니면 response.data.data가 넘어오나? 
            // aiApi.js 코드를 보면 response.data를 리턴함. 
            // 사용자 예시: body: { message, data: { ... } } 

            if (data?.data?.customUserReports) {
                const mappedReports = data.data.customUserReports.map(report => ({
                    id: report.id,
                    title: report.customUserReportName,
                    date: report.createdAt ? report.createdAt.split('T')[0].replace(/-/g, '.') : ''
                }));
                setReports(mappedReports);
                setTotalPages(data.data.pageInfo.totalPages || 1);
            } else {
                setReports([]);
            }
        } catch (error) {
            console.error("리포트 목록 조회 실패:", error);
            // toast.error("목록을 불러오지 못했습니다.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReports(page);
    }, [page]);

    // 수정 핸들러
    const handleEdit = async (id, newTitle) => {
        try {
            await updateAiAnalysisName(id, newTitle);

            // 성공 시 로컬 상태 업데이트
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

                // 삭제 후 목록 갱신
                // 현재 페이지의 마지막 아이템이었다면 이전 페이지로 이동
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
        <div className="w-full min-h-screen bg-white">
            {/* 상단 타이틀 영역 */}
            <div className="container mx-auto px-6 py-12 md:py-16">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                    <div>
                        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">AI 분석</h1>
                        <p className="text-gray-600 text-lg font-medium break-keep">
                            준비의 모든 시간을 더 편리하고 자유롭게, 그리고 그 모든 경험을 더 넓은 세상으로.
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <Button
                            variant="primary"
                            className="!w-auto px-8 shrink-0"
                            onClick={() => navigate('/ai-reports/select-repo')}
                        >
                            분석하러 가기
                        </Button>
                        {/* 가이드 Link 버튼 */}
                        <Link
                            to="/ai-reports/guide"
                            className="w-10 h-10 rounded-lg bg-white border-2 border-gray-300 hover:border-[#9CB86E] hover:bg-[#9CB86E] hover:text-white transition-all duration-200 flex items-center justify-center text-gray-700 font-bold text-lg shadow-sm hover:shadow-md"
                            title="가이드 보기"
                        >
                            ?
                        </Link>
                    </div>
                </div>
            </div>

            {/* 리스트 영역 */}
            <div className="w-full bg-bg-base py-12 min-h-[600px]">
                <div className="container mx-auto px-6 max-w-[1060px]">
                    {/* 목록 헤더 */}
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-12 h-12 bg-[#CCD08F] rounded-lg flex items-center justify-center text-white shadow-sm">
                            {/* 문서 아이콘 */}
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                            </svg>
                        </div>
                        <h2 className="text-xl font-bold text-gray-800">분석 리포트 목록</h2>
                    </div>

                    {/* 목록 */}
                    <div className="space-y-4">
                        {loading ? (
                            <div className="text-center py-12 text-gray-400">Loading...</div>
                        ) : reports.length > 0 ? (
                            reports.map((report) => (
                                <AnalysisListItem
                                    key={report.id}
                                    id={report.id}
                                    title={report.title}
                                    date={report.date}
                                    onCheck={() => navigate(`/ai-reports/${report.id}`)}
                                    // 제목 수정 기능은 API가 없으므로 일단 prop 전달은 하지만 실제 서버 반영은 안됨
                                    onEdit={handleEdit}
                                    onDelete={handleDelete}
                                />
                            ))
                        ) : (
                            <div className="text-center py-12 text-gray-500">
                                생성된 분석 리포트가 없습니다.
                            </div>
                        )}
                    </div>

                    {/* 페이지네이션 */}
                    <div className="flex justify-center mt-12 pb-12">
                        {totalPages > 0 && (
                            <Pagination
                                page={page}
                                totalPages={totalPages}
                                onPageChange={setPage}
                            />
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AiAnalysisList;
