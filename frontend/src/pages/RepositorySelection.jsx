import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Button from '../components/common/Button';

const RepositorySelection = () => {
    const navigate = useNavigate();

    // 더미 데이터: 실제로는 API로 받아와야 함
    const dummyRepos = Array.from({ length: 20 }, (_, i) => ({
        id: i + 1,
        name: `user-repo/project-${i + 1}-example`,
        avatar: `https://avatars.githubusercontent.com/u/${(i % 10) + 1}?v=4`
    }));

    const [selectedRepos, setSelectedRepos] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);

    // 체크박스 토글 핸들러
    const toggleRepo = (repo) => {
        const isSelected = selectedRepos.some((r) => r.id === repo.id);

        if (isSelected) {
            // 이미 선택된 경우 제거
            setSelectedRepos(selectedRepos.filter((r) => r.id !== repo.id));
        } else {
            // 선택되지 않은 경우 추가 (최대 3개 제한)
            if (selectedRepos.length >= 3) {
                alert("최대 3개까지만 선택할 수 있습니다.");
                return;
            }
            setSelectedRepos([...selectedRepos, repo]);
        }
    };

    // 다음 버튼 핸들러
    const handleNext = () => {
        if (selectedRepos.length === 0) {
            alert("최소 1개의 레포지토리를 선택해주세요.");
            return;
        }
        setIsModalOpen(true);
    };

    // 분석 시작 핸들러
    const handleStartAnalysis = () => {
        setIsModalOpen(false);
        // TODO: 실제 분석 로직 또는 다음 페이지 이동
        console.log("분석 시작:", selectedRepos);
        navigate('/ai-reports/result'); // 예시 경로
    };

    return (
        <div className="h-[calc(100vh-64px)] bg-white flex flex-col items-center overflow-hidden">
            {/* 상단 nav spacer (Navbar 높이만큼) */}
            {/* Navbar는 App.jsx에서 공통으로 렌더링되므로 여기서는 여백만 고려하면 됨. 
                만약 Navbar가 fixed라면 pt-16 필요. App.jsx 구조상 Navbar가 위에 배치되므로 별도 처리 불필요. 
            */}

            <div className="w-full max-w-[1000px] h-full px-4 py-8 flex flex-col items-center">

                {/* 메인 컨텐츠 영역 (2 Columns) - flex-1로 남은 공간 채움 */}
                <div className="flex flex-col md:flex-row gap-4 md:gap-8 items-center w-full justify-center flex-1 min-h-0">

                    {/* 좌측: 분석할 레포 선택 */}
                    <div className="w-full md:w-[400px] h-full border border-gray-200 flex flex-col shadow-sm rounded-none">
                        <div className="w-full h-[60px] bg-[#F5F5F5] flex items-center justify-center font-bold text-lg text-gray-800 shrink-0">
                            분석할 레포 선택
                        </div>
                        <div className="p-4 flex-1 overflow-y-auto custom-scrollbar">
                            <div className="text-center py-2 mb-2 bg-gray-50 text-gray-500 text-sm rounded-md mx-2">
                                * 최대 3개까지 선택할 수 있습니다
                            </div>
                            <div className="flex flex-col gap-2">
                                {dummyRepos.map((repo) => {
                                    const isChecked = selectedRepos.some(r => r.id === repo.id);
                                    return (
                                        <div
                                            key={repo.id}
                                            className="flex items-center justify-between p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-50 last:border-0 transition-colors duration-200"
                                            onClick={() => toggleRepo(repo)}
                                        >
                                            <div className="flex items-center gap-3 overflow-hidden">
                                                <img
                                                    src={repo.avatar}
                                                    alt="avatar"
                                                    className="w-8 h-8 rounded-full bg-gray-200 object-cover shrink-0"
                                                />
                                                <span className="text-gray-700 text-base truncate font-medium">{repo.name}</span>
                                            </div>
                                            {/* 커스텀 체크박스 스타일 */}
                                            <div className={`w-6 h-6 border-2 rounded-none flex items-center justify-center transition-colors shrink-0 ${isChecked ? 'bg-black border-black' : 'border-gray-300 bg-white'
                                                }`}>
                                                {isChecked && (
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white" viewBox="0 0 20 20" fill="currentColor">
                                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                    </svg>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* 중앙 화살표 아이콘 */}
                    <div className="hidden md:block text-gray-400 shrink-0">
                        <svg width="24" height="40" viewBox="0 0 24 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M4 4L20 20L4 36" stroke="#555555" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </div>

                    {/* 우측: 선택된 레포 */}
                    <div className="w-full md:w-[400px] h-full border border-gray-200 flex flex-col shadow-sm rounded-none relative">
                        <div className="w-full h-[60px] bg-[#F5F5F5] flex items-center justify-center font-bold text-lg text-gray-800 shrink-0 relative">
                            선택된 레포
                            {selectedRepos.length > 0 && (
                                <button
                                    onClick={() => setSelectedRepos([])}
                                    className="absolute right-4 p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-200 rounded-full transition-all"
                                    title="선택 초기화"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                                    </svg>
                                </button>
                            )}
                        </div>
                        <div className="p-6 flex-1 flex flex-col justify-center overflow-y-auto custom-scrollbar bg-white">
                            <div className="flex flex-col gap-6">
                                {selectedRepos.length > 0 ? (
                                    selectedRepos.map((repo) => (
                                        <div key={repo.id} className="flex items-center gap-3 p-2 animate-fadeIn">
                                            <img
                                                src={repo.avatar}
                                                alt="avatar"
                                                className="w-10 h-10 rounded-full bg-gray-200 object-cover shrink-0"
                                            />
                                            <span className="text-gray-700 text-lg font-medium truncate">{repo.name}</span>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center text-gray-400">
                                        분석할 레포지토리를<br />선택해주세요.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* 하단 버튼 */}
                <div className="mt-8 mb-4 w-full flex justify-center shrink-0">
                    <button
                        onClick={handleNext}
                        className="w-full md:w-[600px] py-4 bg-[#C2BAB5] text-white font-bold text-lg rounded-full hover:bg-[#b0a8a3] transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
                        disabled={selectedRepos.length === 0}
                    >
                        다음 &nbsp;→
                    </button>
                </div>
            </div>

            {/* 확인 모달 */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/30 backdrop-blur-[1px]">
                    <div className="bg-[#CCD08F] w-[400px] md:w-[500px] h-[300px] rounded-lg shadow-xl flex flex-col items-center justify-center relative p-8">
                        {/* 팝업 내용 */}
                        <div className="text-center mb-10">
                            <p className="text-xl md:text-2xl font-bold text-gray-900 leading-relaxed">
                                {selectedRepos.length}개의 프로젝트를 함께 분석합니다.
                            </p>
                        </div>

                        {/* 버튼 그룹 */}
                        <div className="flex gap-0 w-full absolute bottom-0 left-0 h-[80px] border-t border-white/30">
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="flex-1 h-full bg-[#CCD08F] hover:bg-[#c0c483] text-gray-800 font-bold text-lg border-r border-white/30 rounded-bl-lg transition-colors"
                            >
                                돌아가기
                            </button>
                            <button
                                onClick={handleStartAnalysis}
                                className="flex-1 h-full bg-[#CCD08F] hover:bg-[#c0c483] text-gray-800 font-bold text-lg rounded-br-lg transition-colors"
                            >
                                분석하기
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default RepositorySelection;
