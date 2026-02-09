import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Button from '../components/common/Button';
import { getAllRepositories, getAnalyzedRepositories } from '../api/gitApi';
import { toast } from 'react-toastify';

const RepositorySelection = () => {
    const navigate = useNavigate();

    const [repos, setRepos] = useState([]);
    const [selectedRepos, setSelectedRepos] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [analyzedRepoNames, setAnalyzedRepoNames] = useState(new Set());
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);

                // 두 API 요청을 독립적으로 처리 (하나가 실패해도 다른 하나는 성공하도록)
                const [allReposResult, analyzedReposResult] = await Promise.allSettled([
                    getAllRepositories(),
                    getAnalyzedRepositories()
                ]);

                // 1. 전체 레포지토리 매핑
                if (allReposResult.status === 'fulfilled') {
                    // 피드백 반영: 데이터 파싱 우선순위 조정 (value.data -> value)
                    const payload = allReposResult.value;
                    let allReposData = [];

                    if (payload?.data && Array.isArray(payload.data)) {
                        // Axios Response 구조 또는 { data: [...] } 구조 대응
                        allReposData = payload.data;
                    } else if (Array.isArray(payload)) {
                        // 바로 배열이 반환된 경우 대응
                        allReposData = payload;
                    } else {
                        if (process.env.NODE_ENV === 'development') {
                            console.warn("전체 레포지토리 데이터 구조가 예상과 다릅니다:", payload);
                        }
                    }

                    const mappedRepos = allReposData.map((repo) => ({
                        id: repo.full_name,
                        name: repo.full_name,
                        owner: repo.owner?.login || repo.owner, // owner가 객체일 수도, 문자열일 수도 있음
                        avatar: repo.owner?.avatar_url || `https://avatars.githubusercontent.com/${repo.owner}`,
                        htmlUrl: repo.html_url,
                        language: repo.language,
                        isPrivate: repo.private,
                        description: repo.description
                    }));
                    setRepos(mappedRepos);
                } else {
                    console.error("전체 레포지토리 목록 조회 실패:", allReposResult.reason);
                    toast.error("레포지토리 목록을 불러오지 못했습니다. 잠시 후 다시 시도해주세요.");
                }

                // 2. 이미 분석된 레포지토리 이름 Set 생성
                if (analyzedReposResult.status === 'fulfilled') {
                    const payload = analyzedReposResult.value;
                    let analyzedList = [];

                    // 피드백 반영: payload.data 내부 우선 확인
                    if (payload?.data?.analysisGithubRepositoryList) {
                        analyzedList = payload.data.analysisGithubRepositoryList;
                    } else if (payload?.analysisGithubRepositoryList) {
                        analyzedList = payload.analysisGithubRepositoryList;
                    } else {
                        if (process.env.NODE_ENV === 'development') {
                            console.warn("분석된 레포지토리 데이터 구조가 예상과 다릅니다:", payload);
                        }
                    }

                    const analyzedSet = new Set(analyzedList.map(item => item.repoFullName));
                    setAnalyzedRepoNames(analyzedSet);
                } else {
                    if (process.env.NODE_ENV === 'development') {
                        console.warn("분석된 레포지토리 목록 조회 실패:", analyzedReposResult.reason);
                    }
                    // 기능 제한 안내
                    toast.warn("분석 완료 상태를 확인할 수 없어 일부 기능이 제한됩니다.");
                }

            } catch (error) {
                console.error("데이터 로딩 중 치명적 오류:", error);
                toast.error("데이터 로딩 중 오류가 발생했습니다.");
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    // 체크박스 토글 핸들러
    const toggleRepo = (repo) => {


        const isSelected = selectedRepos.some((r) => r.id === repo.id);

        if (isSelected) {
            // 이미 선택된 경우 제거
            setSelectedRepos(selectedRepos.filter((r) => r.id !== repo.id));
        } else {
            // 선택되지 않은 경우 추가 (최대 3개 제한)
            if (selectedRepos.length >= 3) {
                toast.warn("최대 3개까지만 선택할 수 있습니다.");
                return;
            }
            setSelectedRepos([...selectedRepos, repo]);
        }
    };

    // 다음 버튼 핸들러
    const handleNext = () => {
        if (selectedRepos.length === 0) {
            toast.warn("최소 1개의 레포지토리를 선택해주세요.");
            return;
        }
        setIsModalOpen(true);
    };

    // 분석 시작 핸들러
    const handleStartAnalysis = () => {
        setIsModalOpen(false);
        navigate('/ai-reports/setting', { state: { selectedRepos } });
    };

    return (
        <div className="min-h-screen bg-[#F5F5F5] flex flex-col items-center pb-20">
            {/* 상단 nav spacer */}
            <div className="h-6 w-full" />

            <div className="w-full max-w-[1000px] px-4 pt-4 pb-8 flex flex-col items-center">
                {/* 메인 컨텐츠 영역 (2 Columns) */}
                <div className="flex flex-col md:flex-row gap-4 md:gap-8 items-stretch w-full justify-center">
                    {/* 좌측: 분석할 레포 선택 */}
                    <div className="w-full md:w-[400px] h-[500px] border border-gray-200 flex flex-col shadow-sm rounded-none bg-white">
                        <div className="w-full h-[60px] bg-[#F5F5F5] flex items-center justify-center font-bold text-lg text-gray-800 shrink-0">
                            분석할 Repository 선택
                        </div>
                        <div className="p-4 flex-1 overflow-y-auto light-scrollbar">
                            <div className="text-center py-2 mb-2 bg-gray-50 text-gray-500 text-sm rounded-md mx-2">
                                * 최대 3개까지 선택할 수 있습니다
                            </div>
                            <div className="flex flex-col gap-2">
                                {loading ? (
                                    <div className="text-center py-10 text-gray-400">Loading...</div>
                                ) : (
                                    repos.map((repo) => {
                                        const isChecked = selectedRepos.some(r => r.id === repo.id);
                                        const isAnalyzed = analyzedRepoNames.has(repo.id);

                                        return (
                                            <div
                                                key={repo.id}
                                                className={`flex items-center justify-between p-3 border-b border-gray-50 last:border-0 transition-colors duration-200 cursor-pointer hover:bg-gray-50 ${isAnalyzed ? 'bg-gray-50' : ''}`}
                                                onClick={() => toggleRepo(repo)}
                                            >
                                                <div className="flex items-center gap-3 overflow-hidden">
                                                    <img
                                                        src={repo.avatar}
                                                        alt="avatar"
                                                        className="w-8 h-8 rounded-full bg-gray-200 object-cover shrink-0"
                                                    />
                                                    <div className="flex flex-col min-w-0">
                                                        <span className="text-gray-700 text-base truncate font-medium">{repo.name}</span>
                                                        {isAnalyzed && <span className="text-[10px] text-green-600 font-bold">분석 완료 (재분석 가능)</span>}
                                                    </div>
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
                                    })
                                )}
                            </div>
                        </div>
                    </div>

                    {/* 중앙 화살표 아이콘 */}
                    <div className="hidden md:block text-gray-400 shrink-0 self-center">
                        <svg width="24" height="40" viewBox="0 0 24 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M4 4L20 20L4 36" stroke="#555555" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </div>

                    {/* 우측: 선택된 레포 */}
                    <div className="w-full md:w-[400px] h-[500px] border border-gray-200 flex flex-col shadow-sm rounded-none relative bg-white">
                        <div className="w-full h-[60px] bg-[#F5F5F5] flex items-center justify-center font-bold text-lg text-gray-800 shrink-0 relative">
                            선택된 Repository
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
                        <div className="p-6 flex-1 flex flex-col justify-center overflow-y-auto light-scrollbar bg-white">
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
                                    <div className="text-center">
                                        분석할 <span className="font-bold">프로젝트</span> 레포지토리를<br />선택해주세요.
                                        <p className="mt-4 text-[9px] text-gray-500">
                                            * 소스 코드가 없는 빈 저장소나 단순 문서 저장소는 <br />
                                            분석 리포트 생성이 어려울 수 있습니다.
                                        </p>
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
                        className="w-full md:w-[600px] py-3 bg-[#C2BAB5] text-white font-bold text-lg rounded-full hover:bg-[#b0a8a3] transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
                        disabled={selectedRepos.length === 0}
                    >
                        다음 &nbsp;→
                    </button>
                </div>
            </div>

            {/* 확인 모달 */}
            {/* 확인 모달 - Redesigned */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-white w-full max-w-[360px] rounded-[30px] shadow-2xl flex flex-col items-center p-8 transform transition-all">
                        {/* 아이콘 */}
                        <div className="w-16 h-16 bg-[#F4F6DD] rounded-full flex items-center justify-center mb-5">
                            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M20 6L9 17L4 12" stroke="#9FAA7C" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </div>

                        {/* 텍스트 */}
                        <h3 className="text-[22px] font-bold text-[#1A1A1A] mb-3 font-['Wix_Madefor_Text']">
                            분석 준비 완료
                        </h3>
                        <p className="text-[#666666] text-[15px] text-center mb-8 font-['Wix_Madefor_Text'] leading-relaxed">
                            선택하신 <span className="font-bold text-black">{selectedRepos.length}개</span>의 프로젝트를<br />
                            종합적으로 분석하시겠습니까?
                        </p>

                        {/* 버튼 그룹 */}
                        <div className="flex w-full gap-3">
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="flex-1 py-3.5 bg-[#F5F5F5] hover:bg-[#EAEAEA] text-[#7A7777] font-bold text-[15px] rounded-2xl transition-colors font-['Wix_Madefor_Text']"
                            >
                                돌아가기
                            </button>
                            <button
                                onClick={handleStartAnalysis}
                                className="flex-1 py-3.5 bg-[#DBF06D] hover:brightness-95 text-[#1A1A1A] font-bold text-[15px] rounded-2xl transition-all shadow-[0_4px_10px_rgba(219,240,109,0.4)] font-['Wix_Madefor_Text']"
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
