import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Dropdown from '../components/common/Dropdown';

const MOCK_QUESTIONS = [
    {
        id: 1,
        question: "자신의 성장과정과 학창시절을 기술하여 주십시오. (1000자)",
        answer: "",
        limit: 1000,
        repo: '레포 선택',
        keywords: [],
        isAnalyzing: false
    },
    {
        id: 2,
        question: "지원 동기와 입사 후 포부를 기술하여 주십시오. (1000자)",
        answer: "",
        limit: 1000,
        repo: '레포 선택',
        keywords: [],
        isAnalyzing: false
    },
    {
        id: 3,
        question: "성격의 장단점과 생활신조를 기술하여 주십시오. (1000자)",
        answer: "",
        limit: 1000,
        repo: '레포 선택',
        keywords: [],
        isAnalyzing: false
    },
];

const MOCK_REPOS = ['레포 B', 'S14P11B111', 'Algorithm-Study'];

const MOCK_KEYWORD_DB = {
    '레포 B': [
        "Spring Data JPA/QueryDSL 기반 데이터 조회 최적화",
        "Spring Security·JWT 인증/권한 설계",
        "Redis 활용 세션·캐시 설계",
        "REST API 로그/지표 기반 운영 개선"
    ],
    'S14P11B111': [
        "React 컴포넌트 재사용성 강화",
        "TailwindCSS 기반 디자인 시스템 구축",
        "Axios Interceptor 활용 토큰 관리",
        "프론트엔드 성능 최적화 (Lighthouse)"
    ],
    'Algorithm-Study': [
        "백트래킹/DP 알고리즘 문제 해결 능력",
        "시간 복잡도 최적화 경험",
        "Java Stream API 활용 데이터 처리",
        "자료구조 (Stack, Queue, Graph) 응용"
    ]
};

const MOCK_HISTORY_DATA = {
    1: {
        items: [
            { id: 101, version: 'version 1', date: '2026.01.23 14:30', content: "성장과정 초안..." },
            { id: 102, version: 'version 2', date: '2026.01.23 14:45', content: "성장과정 수정본..." }
        ],
        nextVersion: 3
    },
    2: {
        items: [
            { id: 201, version: 'version 1', date: '2026.01.23 15:00', content: "지원동기 초안..." }
        ],
        nextVersion: 2
    },
    3: {
        items: [],
        nextVersion: 1
    }
};


const CoverLetterWrite = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const job = location.state?.job || { company: 'MG 새마을금고', title: '2026년 상반기 채용연계형 인턴 및 경력직 채용' };

    // State
    const [activeTab, setActiveTab] = useState(1);
    const [questions, setQuestions] = useState(MOCK_QUESTIONS);
    const [isRepoOpen, setIsRepoOpen] = useState(false);

    // UI States for Features (Analysis & Chat)
    const [baekguQuery, setBaekguQuery] = useState('');

    // History State (Per Question) - now includes nextVersion metadata
    const [history, setHistory] = useState(MOCK_HISTORY_DATA);

    // Derived Data
    const activeQ = questions.find(q => q.id === activeTab) || questions[0];
    const currentHistoryState = history[activeTab] || { items: [], nextVersion: 1 };
    const currentHistory = currentHistoryState.items;

    // Helper: Get formatted current time
    const getCurrentTime = () => {
        const now = new Date();
        return `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    };

    const handleAnswerChange = (e) => {
        const newText = e.target.value;
        setQuestions(prev => prev.map(q => q.id === activeTab ? { ...q, answer: newText } : q));
    };

    // Repo Selection Handler
    const handleRepoSelect = (repoName) => {
        setQuestions(prev => prev.map(q => q.id === activeTab ? { ...q, repo: repoName } : q));
        setIsRepoOpen(false);
    };

    // Feature: Simulate AI Analysis
    const handleAnalyze = () => {
        // Use activeQ.repo
        if (!activeQ.repo || activeQ.repo === '레포 선택') return alert('레포지토리를 선택해주세요.');

        // Set analyzing state for this question
        setQuestions(prev => prev.map(q => q.id === activeTab ? { ...q, isAnalyzing: true } : q));

        // Simulate API call delay
        setTimeout(() => {
            const newKeywords = MOCK_KEYWORD_DB[activeQ.repo] || [];

            const draftText = `[AI 자동 생성 초안 - ${activeQ.repo} 분석 기반]

저는 대학 시절 컴퓨터공학을 전공하며, 단순히 이론을 배우는 것을 넘어 실제 문제를 해결하는 기술에 깊은 관심을 가져왔습니다. 특히 '${activeQ.repo}' 프로젝트를 진행하면서, 기존의 비효율적인 데이터 처리 방식을 개선하고자 주도적으로 아키텍처를 설계하고 구현한 경험이 있습니다.

(이하 ${activeQ.repo} 관련 내용이 이어집니다...)
${newKeywords.length > 0 ? `특히 ${newKeywords[0]} 경험을 통해...` : ''}

앞으로도 끊임없이 새로운 기술을 학습하고 적용하며, 사용자에게 더 나은 경험을 제공하는 개발자로 성장하고 싶습니다.`;

            // Update Answer, Keywords, Stop Analyzing
            setQuestions(prev => prev.map(q => q.id === activeTab ? {
                ...q,
                answer: draftText,
                keywords: newKeywords,
                isAnalyzing: false
            } : q));

            // Add New Version to History
            const newVersionNum = currentHistoryState.nextVersion;
            const newEntry = {
                id: Date.now(),
                version: `version ${newVersionNum}`,
                date: getCurrentTime(),
                content: draftText
            };

            setHistory(prev => ({
                ...prev,
                [activeTab]: {
                    items: [newEntry, ...(prev[activeTab]?.items || [])],
                    nextVersion: newVersionNum + 1
                }
            }));

        }, 1500);
    };

    // Feature: Simulate Ask Baekgu (AI Modification)
    const handleAskBaekgu = () => {
        if (!baekguQuery.trim()) return;

        const newDraft = `[AI 수정됨 - "${baekguQuery}" 요청 반영]

(사용자의 요청사항인 "${baekguQuery}"에 맞춰 수정된 내용입니다.)

저는 대학 시절 컴퓨터공학을 전공하며... (수정된 본문 내용)

${activeQ.answer.substring(0, 100)}...`;

        // Update Answer
        setQuestions(prev => prev.map(q => q.id === activeTab ? { ...q, answer: newDraft } : q));

        // Append New Version to History
        const newVersionNum = currentHistoryState.nextVersion;
        const newEntry = {
            id: Date.now(),
            version: `version ${newVersionNum}`,
            date: getCurrentTime(),
            content: newDraft
        };

        setHistory(prev => ({
            ...prev,
            [activeTab]: {
                items: [newEntry, ...(prev[activeTab]?.items || [])],
                nextVersion: newVersionNum + 1
            }
        }));
        setBaekguQuery('');
    };

    // Feature: Save (Update Current Version or Create New)
    const handleSave = () => {
        if (currentHistory.length === 0) {
            // First time saving
            const newVersionNum = currentHistoryState.nextVersion;
            const newEntry = {
                id: Date.now(),
                version: `version ${newVersionNum}`,
                date: getCurrentTime(),
                content: activeQ.answer
            };
            setHistory(prev => ({
                ...prev,
                [activeTab]: {
                    items: [newEntry],
                    nextVersion: newVersionNum + 1
                }
            }));
            alert('초안이 저장되었습니다.');
        } else {
            // Update latest version
            const updatedLatest = {
                ...currentHistory[0],
                date: getCurrentTime(),
                content: activeQ.answer
            };

            const newTabHistoryItems = [...currentHistory];
            newTabHistoryItems[0] = updatedLatest;

            setHistory(prev => ({
                ...prev,
                [activeTab]: {
                    ...prev[activeTab],
                    items: newTabHistoryItems
                }
            }));
            alert('현재 버전이 업데이트되었습니다.');
        }
    };

    // Visual Only: Delete Version
    const handleDeleteVersion = (e, index) => {
        e.stopPropagation();
        if (window.confirm('정말 삭제하시겠습니까?')) {
            setHistory(prev => ({
                ...prev,
                [activeTab]: {
                    ...prev[activeTab],
                    items: prev[activeTab].items.filter((_, i) => i !== index)
                }
            }));
        }
    };


    return (
        <div className="min-h-screen bg-[#F5F5F5] pt-20 pb-10 px-4 md:px-8 font-sans">
            <div className="max-w-[1600px] mx-auto">

                {/* Header Title */}
                <h1 className="text-2xl font-bold text-gray-900 mb-6">
                    {job.company} - {job.title}
                </h1>

                <div className="flex flex-col lg:flex-row gap-6">

                    {/* Left Column: Editor (70%) */}
                    <div className="flex-1 flex flex-col">

                        {/* Tabs */}
                        <div className="flex items-center gap-1 mb-0 pl-1">
                            {questions.map((q, idx) => (
                                <button
                                    key={q.id}
                                    onClick={() => setActiveTab(q.id)}
                                    className={`px-6 py-2 rounded-t-lg text-sm font-medium transition-colors border-t border-r border-l ${activeTab === q.id
                                        ? 'bg-white text-gray-900 border-gray-200 shadow-sm z-10'
                                        : 'bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100'
                                        }`}
                                >
                                    {idx + 1}
                                </button>
                            ))}
                        </div>

                        {/* Editor Card */}
                        <div className="bg-white rounded-lg rounded-tl-none shadow-sm border border-gray-200 p-8 flex flex-col h-[700px] relative">
                            {/* Question Title */}
                            <h3 className="text-lg font-bold text-gray-800 mb-6 border-b border-gray-100 pb-4">
                                문항 {activeTab}. {activeQ.question}
                            </h3>

                            {/* Text Area */}
                            <div className="flex-1 relative mb-6">
                                <div className="absolute inset-0 border border-dashed border-gray-300 rounded-lg p-6 bg-[#FAFAFA]/50">
                                    {/* Placeholder styled text if empty (Visual cue from design) */}
                                    {!activeQ.answer && (
                                        <div className="text-center text-gray-400 text-sm leading-relaxed absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-3/4">
                                            <p className="mb-2">AI가 자동으로 써주는 초안 내용이 레포 선택되면 자동으로 작성되어야 함.</p>
                                            <p className="mb-2">그런데, 여기서도 키보드 입력이 됨.<br />사용자가 초안 내용을 수정할 수 있음</p>
                                        </div>
                                    )}
                                    <textarea
                                        className="w-full h-full bg-transparent resize-none outline-none text-gray-800 leading-relaxed custom-scrollbar relative z-10"
                                        placeholder=""
                                        value={activeQ.answer}
                                        onChange={handleAnswerChange}
                                        spellCheck="false"
                                    />
                                </div>
                                <div className="absolute bottom-4 right-4 z-20 flex items-center gap-2">
                                    <span className={`text-sm ${activeQ.answer.length > activeQ.limit ? 'text-red-500 font-bold' : 'text-gray-400'}`}>
                                        {activeQ.answer.length}/{activeQ.limit}자
                                    </span>
                                    <button
                                        onClick={handleSave}
                                        className="px-4 py-1.5 bg-black text-white text-xs rounded hover:bg-gray-800"
                                    >
                                        저장
                                    </button>
                                </div>
                            </div>

                            {/* 'Ask Baekgu' Bar (Interactive) */}
                            <div className="mt-auto pt-4 border-t border-gray-100">
                                <div className="relative flex gap-2">
                                    <input
                                        type="text"
                                        value={baekguQuery}
                                        maxLength={100}
                                        onChange={(e) => setBaekguQuery(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleAskBaekgu()}
                                        placeholder="백구에게 물어보기 (100자 이내)"
                                        className="flex-1 pl-6 pr-24 py-4 bg-white border border-gray-200 rounded-full shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all placeholder-gray-400 text-sm"
                                    />
                                    <span className="absolute right-14 top-1/2 transform -translate-y-1/2 text-xs text-gray-400 font-medium">
                                        {baekguQuery.length}/100
                                    </span>
                                    <button
                                        onClick={handleAskBaekgu}
                                        className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-blue-600"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                                        </svg>
                                    </button>
                                </div>
                            </div>

                        </div>
                    </div>

                    {/* Right Column: Sidebar (30%) */}
                    <div className="w-full lg:w-[350px] flex flex-col gap-6 lg:mt-9">

                        {/* Repository Selection */}
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                            <h3 className="font-bold text-base text-gray-900 mb-4">레포지토리 선택</h3>
                            <div className="flex gap-2 mb-4">
                                <Dropdown
                                    title={activeQ.repo}
                                    options={MOCK_REPOS}
                                    selectedValue={activeQ.repo}
                                    isOpen={isRepoOpen}
                                    onToggle={() => setIsRepoOpen(!isRepoOpen)}
                                    onSelect={(name, val) => handleRepoSelect(val)}
                                    className="flex-1 w-full"
                                />
                                <button
                                    onClick={handleAnalyze}
                                    disabled={activeQ.isAnalyzing}
                                    className={`px-4 py-2 bg-black text-white rounded text-sm font-medium hover:bg-gray-800 whitespace-nowrap transition-all ${activeQ.isAnalyzing ? 'opacity-70 cursor-not-allowed' : ''}`}
                                >
                                    {activeQ.isAnalyzing ? '분석 중...' : '분석'}
                                </button>
                            </div>
                        </div>

                        {/* Recommended Keywords */}
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 animate-fadeIn min-h-[140px]">
                            <h4 className="font-bold text-gray-900 mb-4 text-base">추천 키워드</h4>
                            {activeQ.keywords && activeQ.keywords.length > 0 ? (
                                <div className="flex gap-2 flex-wrap">
                                    {activeQ.keywords.map((k, i) => (
                                        <span key={i} className="bg-gray-100 px-3 py-2 rounded text-sm font-medium text-gray-700 leading-snug break-keep text-left hover:bg-gray-200 transition-colors cursor-default">
                                            # {k}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex items-center justify-center h-20 text-center">
                                    <p className="text-gray-400 text-sm">
                                        레포지토리 분석을 실행하면,<br />
                                        직무와 관련된 추천 키워드가 표시됩니다.
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* History */}
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 flex-1 min-h-[300px] flex flex-col">
                            <h3 className="font-bold text-base text-gray-900 mb-4 flex items-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                기록 ({currentHistory.length})
                            </h3>
                            <div className="flex flex-col gap-3 max-h-[220px] overflow-y-auto custom-scrollbar pr-1">
                                {currentHistory.length === 0 ? (
                                    <p className="text-gray-400 text-sm text-center py-4">저장된 기록이 없습니다.</p>
                                ) : (
                                    currentHistory.map((h, idx) => (
                                        <div
                                            key={h.id}
                                            className="flex items-center justify-between p-3 bg-gray-50 rounded group hover:bg-gray-100 transition-colors cursor-pointer"
                                            onClick={() => {
                                                if (window.confirm(`${h.version} 내용을 불러오시겠습니까? 현재 작성 중인 내용은 사라집니다.`)) {
                                                    setQuestions(prev => prev.map(q => q.id === activeTab ? { ...q, answer: h.content } : q));
                                                }
                                            }}
                                        >
                                            <div>
                                                <p className="font-bold text-sm text-gray-800">{h.version}</p>
                                                <p className="text-xs text-gray-400 mt-0.5">{h.date}</p>
                                            </div>
                                            <button
                                                onClick={(e) => handleDeleteVersion(e, idx)}
                                                className="text-gray-300 hover:text-red-500 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                                                </svg>
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                    </div>

                </div>
            </div>
        </div>
    );
};

export default CoverLetterWrite;
