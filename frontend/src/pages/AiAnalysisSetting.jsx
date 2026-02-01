import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import { requestAiAnalysis } from '../api/aiApi'; // import 추가
import { toast } from 'react-toastify';
import AiAnalysisLoading from './AiAnalysisLoading';

const AiAnalysisSetting = () => {
    const navigate = useNavigate();
    const location = useLocation();

    // 이전 페이지에서 전달된 선택된 레포지토리 목록
    const passedRepos = location.state?.selectedRepos || [];

    // 더미 데이터 (테스트용)
    const initialRepos = passedRepos.length > 0 ? passedRepos : [
        { id: 1, name: 'rjiwoo/WorkingTitle-daylog', avatar: 'https://avatars.githubusercontent.com/u/1?v=4', description: '코딩동아리 "감자" 서버 자동화 배포 및 포트폴리오 관리 프로젝트', lang: 'Java', isPublic: true },
    ];

    const [selectedRepos, setSelectedRepos] = useState(initialRepos);
    const [configs, setConfigs] = useState(
        selectedRepos.reduce((acc, repo) => ({
            ...acc,
            [repo.id]: {
                position: '',
                framework: '',
                description: '',
                isFixed: false
            }
        }), {})
    );

    const [attachedFile, setAttachedFile] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false); // 로딩 상태

    // 옵션 정의
    const positionOptions = [
        { value: 'backend', label: 'Backend' },
        { value: 'frontend', label: 'Frontend' },
        { value: 'ai', label: 'AI' }
    ];

    const getFrameworkOptions = (position) => {
        switch (position) {
            case 'backend':
                return [
                    { value: 'spring', label: 'Spring' },
                    { value: 'fastapi', label: 'FastAPI' },
                    { value: 'django', label: 'Django' }
                ];
            case 'frontend':
                return [
                    { value: 'react', label: 'React' },
                    { value: 'vue', label: 'Vue' }
                ];
            default:
                return [];
        }
    };

    const handleConfigChange = (repoId, field, value) => {
        setConfigs(prev => {
            const newConfig = { ...prev[repoId], [field]: value };

            // 포지션 변경 시 프레임워크 초기화
            if (field === 'position') {
                newConfig.framework = '';
            }

            return { ...prev, [repoId]: newConfig };
        });
    };

    const handleToggleFixed = (repoId) => {
        setConfigs(prev => ({
            ...prev,
            [repoId]: {
                ...prev[repoId],
                isFixed: !prev[repoId].isFixed
            }
        }));
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setAttachedFile(file);
        }
    };

    const handleNext = async () => {
        // 유효성 검사 및 데이터 수집
        // User 명세에 따라 JSON Body로 전송
        const requestBody = {
            owner_list: [],
            repo_list: [],
            user_input_list: [],
            position_list: [],
            framework_list: []
        };

        for (const repo of selectedRepos) {
            const config = configs[repo.id];
            if (!config.position) {
                alert(`'${repo.name}'의 포지션을 선택해주세요.`);
                return;
            }
            if (config.position !== 'ai' && !config.framework) {
                alert(`'${repo.name}'의 프레임워크를 선택해주세요.`);
                return;
            }

            // 데이터 수집 및 안전한 파싱
            let owner = '';
            let repoName = repo.name;

            if (repo.name.includes('/')) {
                const parts = repo.name.split('/');
                if (parts.length >= 2) {
                    owner = parts[0];
                    repoName = parts[1];
                }
            }

            // JSON 배열에 추가
            requestBody.owner_list.push(owner);
            requestBody.repo_list.push(repoName);
            requestBody.user_input_list.push(config.description || '');
            requestBody.position_list.push(config.position);
            requestBody.framework_list.push(config.framework || 'none');
        }

        // 파일 첨부는 현재 JSON 명세에 없으므로 제외 (백엔드 스펙 확인 불명확)
        // if (attachedFile) { ... } 

        setIsSubmitting(true);
        try {
            await requestAiAnalysis(requestBody);

            toast.success("분석 요청이 완료되었습니다. 목록 화면으로 이동합니다.");
            navigate('/ai-reports');

        } catch (error) {
            console.error("분석 요청 실패:", error);

            const errorMessage = error.response?.data?.message || "분석 요청 중 오류가 발생했습니다.";
            toast.error(errorMessage);
        } finally {
            setIsSubmitting(false);
        }
    };

    // 레포 카드 렌더링 (index: 0, 1, 2)
    const renderRepoCard = (index) => {
        const repo = selectedRepos[index];

        // 레포지토리가 없는 슬롯 (빈 칸)
        if (!repo) {
            return (
                <div key={`empty-${index}`} className="w-full flex flex-col gap-4 opacity-50 grayscale pointer-events-none select-none">
                    {/* 1. 빈 정보 카드 */}
                    <div className="border border-gray-200 p-5 bg-gray-50 h-[140px] flex flex-col justify-center items-center rounded-none">
                        <div className="text-gray-300 mb-2">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-10 h-10">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 9.776c.112-.017.227-.026.344-.026h15.812c.117 0 .232.009.344.026m-16.5 0a2.25 2.25 0 00-1.883 2.542l.857 6A2.25 2.25 0 004.836 21h14.328a2.25 2.25 0 002.229-1.932l.857-6a2.25 2.25 0 00-1.883-2.542m-16.5 0V6A2.25 2.25 0 016 3.75h3.879a1.5 1.5 0 011.06.44l2.122 2.12a1.5 1.5 0 001.06.44H18A2.25 2.25 0 0120.25 9v.776" />
                            </svg>
                        </div>
                        <p className="text-gray-300 font-medium">선택된 레포지토리 없음</p>
                    </div>

                    {/* 2. 빈 Position */}
                    <div className="flex items-center border border-gray-200 h-[50px] bg-gray-50 rounded-none">
                        <div className="w-[100px] h-full flex items-center justify-center border-r border-gray-200 text-gray-300">position</div>
                        <div className="flex-1"></div>
                    </div>

                    {/* 3. 빈 Framework */}
                    <div className="flex items-center border border-gray-200 h-[50px] bg-gray-50 rounded-none">
                        <div className="w-[100px] h-full flex items-center justify-center border-r border-gray-200 text-gray-300">framework</div>
                        <div className="flex-1"></div>
                    </div>

                    {/* 4. 빈 Input */}
                    <div className="border border-gray-200 p-3 h-[180px] bg-gray-50 rounded-none"></div>
                </div>
            );
        }

        // 레포지토리가 있는 슬롯
        const config = configs[repo.id] || {}; // 안전한 접근
        const frameworkOptions = getFrameworkOptions(config.position);
        const isAi = config.position === 'ai';

        return (
            <div key={repo.id} className="w-full flex flex-col gap-4">
                {/* 1. 레포 정보 카드 (모서리 각지게: rounded-none) */}
                <div className="border border-sky-400 p-5 bg-white shadow-sm h-[140px] flex flex-col justify-between relative rounded-none">
                    <div className="flex items-start gap-3">
                        <div className="mt-1 text-gray-400 shrink-0">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                            </svg>
                        </div>
                        <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-2">
                                <span className="font-bold text-gray-800 text-lg truncate">{repo.name}</span>
                                <span className="border border-gray-300 px-2 py-0.5 text-[10px] text-gray-500 font-medium rounded-none">Public</span>
                            </div>
                            <p className="text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">
                                {repo.description || '설명이 없습니다.'}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-gray-600 mt-2">
                        <div className="flex items-center gap-1">
                            <span className="w-3 h-3 bg-yellow-600 block rounded-none"></span>
                            <span>{repo.lang || 'Java'}</span>
                        </div>
                        {repo.star && (
                            <div className="flex items-center gap-1">
                                <span>★</span>
                                <span>{repo.star}</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* 2. Position Select (모서리 각지게) */}
                <div className="flex items-center border border-gray-300 h-[50px] rounded-none">
                    <div className="w-[100px] h-full bg-gray-50 flex items-center justify-center border-r border-gray-300 font-medium text-gray-600">
                        position
                    </div>
                    <div className="flex-1 px-4 relative">
                        <select
                            className="w-full h-full bg-transparent outline-none appearance-none cursor-pointer"
                            value={config.position || ''}
                            onChange={(e) => handleConfigChange(repo.id, 'position', e.target.value)}
                        >
                            <option value="" disabled>선택</option>
                            {positionOptions.map(opt => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                        </select>
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                            ▼
                        </div>
                    </div>
                </div>

                {/* 3. Framework Select (모서리 각지게) */}
                <div className="flex items-center border border-gray-300 h-[50px] rounded-none">
                    <div className="w-[100px] h-full bg-gray-50 flex items-center justify-center border-r border-gray-300 font-medium text-gray-600">
                        framework
                    </div>
                    <div className="flex-1 px-4 relative">
                        <select
                            className="w-full h-full bg-transparent outline-none appearance-none cursor-pointer disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
                            value={config.framework || ''}
                            onChange={(e) => handleConfigChange(repo.id, 'framework', e.target.value)}
                            disabled={!config.position || isAi}
                        >
                            <option value="" disabled>선택</option>
                            {frameworkOptions.map(opt => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                        </select>
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                            ▼
                        </div>
                    </div>
                </div>

                {/* 4. Text Input (모서리 각지게) */}
                {config.isFixed ? (
                    <div className="border border-gray-300 p-3 h-[180px] relative bg-gray-50 rounded-none">
                        <p className="w-full h-full text-sm text-gray-700 custom-scrollbar overflow-y-auto pr-2 whitespace-pre-wrap">
                            {config.description}
                        </p>
                        <button
                            onClick={() => handleToggleFixed(repo.id)}
                            className="absolute bottom-3 right-3 text-gray-400 hover:text-gray-700 transition-colors p-1"
                            title="수정하기"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
                            </svg>
                        </button>
                    </div>
                ) : (
                    <div className="border border-gray-300 p-3 h-[180px] relative bg-white rounded-none">
                        <textarea
                            className="w-full h-full resize-none outline-none text-sm text-gray-700 custom-scrollbar pr-8 bg-transparent"
                            placeholder="이 프로젝트에서 담당한 역할이나 구현한 주요 기능에 대해 설명해주세요. (최대 200자)"
                            maxLength={200}
                            value={config.description || ''}
                            onChange={(e) => handleConfigChange(repo.id, 'description', e.target.value)}
                        />
                        <button
                            onClick={() => handleToggleFixed(repo.id)}
                            className="absolute bottom-3 right-3 text-gray-400 hover:text-blue-500 transition-colors p-1"
                            title="저장하기"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                            </svg>
                        </button>
                        <div className="absolute bottom-3 left-3 text-xs text-gray-400">
                            {config.description?.length || 0} / 200
                        </div>
                    </div>
                )}
            </div>
        );
    };

    if (isSubmitting) {
        return <AiAnalysisLoading />;
    }

    return (
        <div className="min-h-screen bg-white flex flex-col items-center pb-20">
            {/* 상단 nav spacer */}

            <div className="w-full max-w-[1200px] px-4 mt-12 flex flex-col gap-10">
                {/* 레포지토리 리스트 영역 (항상 3칸) */}
                <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full`}>
                    {[0, 1, 2].map(index => renderRepoCard(index))}
                </div>

                {/* 추가 포트폴리오 첨부 영역 (모서리 각지게) */}
                <div className="w-full border border-gray-300 p-6 flex flex-col items-center justify-center gap-4 h-[150px] bg-white rounded-none">
                    <p className="font-bold text-gray-700">추가 포트폴리오 첨부</p>

                    <div className="flex flex-col items-center gap-2">
                        {attachedFile ? (
                            <div className="flex items-center gap-2 text-green-600 bg-green-50 px-4 py-2 rounded-none border border-green-100">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                                </svg>
                                <span className="text-sm font-medium">{attachedFile.name} ({(attachedFile.size / 1024 / 1024).toFixed(2)} MB)</span>
                                <button onClick={() => setAttachedFile(null)} className="text-red-500 ml-4 hover:underline text-xs font-bold">삭제</button>
                            </div>
                        ) : (
                            <>
                                <p className="text-sm text-gray-500">PDF 형식의 파일만 첨부 가능합니다. (최대 50MB / 1개)</p>
                                <label
                                    htmlFor="portfolio-upload"
                                    className="cursor-pointer px-6 py-2 bg-gray-800 text-white text-sm font-medium hover:bg-gray-700 transition-colors rounded-none"
                                >
                                    파일 선택
                                </label>
                                <input
                                    id="portfolio-upload"
                                    type="file"
                                    accept=".pdf"
                                    className="hidden"
                                    onChange={handleFileChange}
                                />
                            </>
                        )}
                    </div>
                </div>

                {/* 하단 버튼 */}
                <div className="mt-8 mb-4 w-full flex justify-center">
                    <button
                        onClick={handleNext}
                        className="w-full md:w-[600px] py-4 bg-[#C2BAB5] text-white font-bold text-lg hover:bg-[#b0a8a3] transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-md rounded-none"
                    >
                        다음 &nbsp;→
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AiAnalysisSetting;
