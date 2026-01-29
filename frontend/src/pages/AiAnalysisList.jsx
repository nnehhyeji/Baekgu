import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AnalysisListItem from '../components/features/ai-analysis/AnalysisListItem';
import Pagination from '../components/common/Pagination';
import Button from '../components/common/Button';

const AiAnalysisList = () => {
    const navigate = useNavigate();
    const [page, setPage] = useState(0);
    const ITEMS_PER_PAGE = 5;

    // 더미 데이터 생성 (20개)
    const initialReports = Array.from({ length: 23 }, (_, i) => ({
        id: i + 1,
        title: `회원의 재무 관리 및 목표 저축을 지원하는 서비스 ${i + 1}`,
        date: '2025.01.29'
    })).reverse(); // 최신순

    const [reports, setReports] = useState(initialReports);

    // 페이지네이션 계산
    const totalPages = Math.ceil(reports.length / ITEMS_PER_PAGE);
    const paginatedReports = reports.slice(page * ITEMS_PER_PAGE, (page + 1) * ITEMS_PER_PAGE);

    const handleEdit = (id, newTitle) => {
        setReports(reports.map(report =>
            report.id === id ? { ...report, title: newTitle } : report
        ));
    };

    const handleDelete = (id) => {
        if (window.confirm('정말 이 리포트를 삭제하시겠습니까?')) {
            const newReports = reports.filter(report => report.id !== id);
            setReports(newReports);

            // 현재 페이지에 아이템이 없으면 이전 페이지로 이동 (첫 페이지가 아닐 경우)
            const newTotalPages = Math.ceil(newReports.length / ITEMS_PER_PAGE);
            if (page >= newTotalPages && page > 0) {
                setPage(page - 1);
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
                    <Button
                        variant="primary"
                        className="!w-auto px-8 shrink-0"
                        onClick={() => console.log("분석 페이지로 이동")} // 추후 구현 필요
                    >
                        분석하러 가기
                    </Button>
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
                        {paginatedReports.length > 0 ? (
                            paginatedReports.map((report) => (
                                <AnalysisListItem
                                    key={report.id}
                                    id={report.id}
                                    title={report.title}
                                    date={report.date}
                                    onCheck={() => console.log(`Check analysis ${report.id}`)}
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
                        <Pagination
                            page={page}
                            totalPages={totalPages}
                            onPageChange={setPage}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AiAnalysisList;
