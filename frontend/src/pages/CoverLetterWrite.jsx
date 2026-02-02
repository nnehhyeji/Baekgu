import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Dropdown from '../components/common/Dropdown';
import {
    getCoverLetterQuestions,
    getQuestionDetail,
    getAnswerVersions,
    getAnswerVersionDetail,
    updateAnswerContent
} from '../api/coverLetterApi';
import { getJobPostingDetail } from '../api/jobApi';
import { getAnalyzedRepositories } from '../api/gitApi';
import { getSingleAnalysisDetail } from '../api/aiApi';
import { toast } from 'react-toastify';

const CoverLetterWrite = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { job, coverLetterId } = location.state || {};

    // State
    const [activeTab, setActiveTab] = useState(null); // questionId
    const [questions, setQuestions] = useState([]);
    const [history, setHistory] = useState({}); // { [questionId]: { items: [], nextVersion: 1 } }
    const [currentVersionId, setCurrentVersionId] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [coverLetterName, setCoverLetterName] = useState(''); // 자소서 이름

    // AI & Git State
    const [analyzedRepos, setAnalyzedRepos] = useState([]); // [{ id, name, url, singleAnalysisId }]
    const [selectedRepoId, setSelectedRepoId] = useState(null); // singleAnalysisId
    const [isRepoOpen, setIsRepoOpen] = useState(false);
    const [baekguQuery, setBaekguQuery] = useState('');

    // Derived Data
    const activeQ = questions.find(q => q.id === activeTab) || { question: '', answer: '', limit: 1000, keywords: [] };
    const currentHistoryState = history[activeTab] || { items: [], nextVersion: 1 };
    const currentHistory = currentHistoryState.items;

    // 1. Initial Load: Fetch Questions & Real Repositories
    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                setIsLoading(true);

                console.log('=== fetchInitialData 시작 ===');
                console.log('coverLetterId:', coverLetterId);
                console.log('job:', job);

                // Case 1: 이미 작성중인 자소서가 있는 경우
                if (coverLetterId) {
                    console.log('Case 1: coverLetterId 있음, API 호출 시작');
                    const qResponse = await getCoverLetterQuestions(coverLetterId);
                    console.log('getCoverLetterQuestions 응답:', qResponse);

                    const qData = qResponse.data || qResponse;
                    console.log('qData:', qData);

                    if (qData && qData.questionIds) {
                        const qIds = qData.questionIds;
                        console.log('questionIds:', qIds);

                        // 자소서 이름 저장
                        if (qData.name) {
                            console.log('자소서 이름 설정:', qData.name);
                            setCoverLetterName(qData.name);
                        }

                        // 질문 ID만으로 초기 탭 생성 (상세는 탭 클릭 시 로드)
                        const initialQuestions = qIds.map((id) => ({
                            id,
                            question: '',  // 비어있음 - 탭 클릭 시 로드
                            answer: '',
                            limit: 0,
                            keywords: [],
                            isAnalyzing: false
                        }));

                        console.log('초기 questions 배열:', initialQuestions);
                        setQuestions(initialQuestions);

                        if (qIds.length > 0 && !activeTab) {
                            console.log('첫 번째 탭 활성화:', qIds[0]);
                            setActiveTab(qIds[0]);
                        }
                    } else {
                        console.error('qData에 questionIds 없음!', qData);
                    }
                }
                // Case 2: 자소서 없이 질문만 보러 온 경우
                else if (job) {
                    console.log('Case 2: coverLetterId 없음, job만 있음');
                    const jobId = job.id || job.postingId;
                    if (jobId) {
                        try {
                            const jobRes = await getJobPostingDetail(jobId);
                            const jobDetail = jobRes.data?.data || jobRes.data;
                            const jobQuestions = jobDetail?.postingQuestions || [];

                            const initialQuestions = jobQuestions.map((jobQ, index) => ({
                                id: jobQ.id || index,  // 임시 ID
                                question: jobQ.questionText || `질문 ${index + 1}`,
                                answer: '',
                                limit: jobQ.maxChars || 1000,
                                keywords: [],
                                isAnalyzing: false
                            }));

                            setQuestions(initialQuestions);
                            if (initialQuestions.length > 0) {
                                setActiveTab(initialQuestions[0].id);
                            }
                        } catch (err) {
                            console.error("Failed to fetch job posting:", err);
                            toast.error("공고 정보를 불러오는데 실패했습니다.");
                        }
                    }
                } else {
                    console.warn('coverLetterId도 없고 job도 없음!');
                }

                // Fetch Analyzed Repos (optional - failure is non-blocking)
                try {
                    const repoData = await getAnalyzedRepositories();
                    if (repoData.data && repoData.data.analysisGithubRepositoryList) {
                        const repos = repoData.data.analysisGithubRepositoryList.map(r => ({
                            id: r.singleAnalysisId,
                            name: r.repoFullName,
                            url: r.repoUrl
                        }));
                        setAnalyzedRepos(repos);
                    }
                } catch (repoError) {
                    // Analyzed repos are optional, silently fail
                    console.warn("Could not load analyzed repositories:", repoError);
                }
            } catch (error) {
                console.error("Failed to fetch initial data:", error);
                // coverLetterId만 500 에러 시 토스트 표시
                if (coverLetterId) {
                    toast.error("자소서 정보를 불러오는데 실패했습니다.");
                }
            } finally {
                setIsLoading(false);
                console.log('=== fetchInitialData 종료 ===');
            }
        };
        fetchInitialData();
    }, [coverLetterId]);

    // 2. Tab Change: Fetch Question Detail and Versions
    useEffect(() => {
        const fetchQuestionData = async () => {
            if (!coverLetterId || !activeTab) return;

            try {
                // 질문 상세 정보 가져오기 (탭 변경 시마다)
                const questionDetail = await getQuestionDetail(coverLetterId, activeTab);
                if (questionDetail.data) {
                    setQuestions(prev => prev.map(q =>
                        q.id === activeTab ? {
                            ...q,
                            question: questionDetail.data.questionText,
                            limit: questionDetail.data.maxChars
                        } : q
                    ));
                }
            } catch (error) {
                console.error("Failed to fetch question detail:", error);
                // 404 등 에러 발생 시 기본 텍스트 설정
                const questionIndex = questions.findIndex(q => q.id === activeTab);
                if (questionIndex !== -1) {
                    setQuestions(prev => prev.map(q =>
                        q.id === activeTab ? {
                            ...q,
                            question: `문항 ${questionIndex + 1}`,
                            limit: 1000
                        } : q
                    ));
                    toast.warning(`문항 정보를 불러올 수 없습니다. (questionId: ${activeTab})`);
                }
            }

            try {
                // 답변 버전 목록 가져오기
                const data = await getAnswerVersions(coverLetterId, activeTab);
                if (data.data && data.data.answerVersions) {
                    const versions = data.data.answerVersions.map(v => ({
                        id: v.versionId,
                        version: `version ${v.versionName}`,
                        date: new Date(v.modifiedAt).toLocaleString(),
                        content: ''
                    }));

                    setHistory(prev => ({
                        ...prev,
                        [activeTab]: {
                            items: versions,
                            nextVersion: versions.length + 1
                        }
                    }));

                    // Load the latest version detail if available
                    if (versions.length > 0) {
                        loadVersionDetail(versions[versions.length - 1].id);
                    } else {
                        // No versions yet - clear answer
                        setCurrentVersionId(null);
                        setQuestions(prev => prev.map(q => q.id === activeTab ? {
                            ...q,
                            answer: ''
                        } : q));
                    }
                }
            } catch (error) {
                console.error("Failed to fetch versions:", error);
            }
        };
        fetchQuestionData();
    }, [coverLetterId, activeTab]);

    const loadVersionDetail = async (versionId) => {
        if (!coverLetterId || !activeTab || !versionId) return;
        try {
            const data = await getAnswerVersionDetail(coverLetterId, activeTab, versionId);
            if (data.data) {
                const detail = data.data;
                setQuestions(prev => prev.map(q => q.id === activeTab ? {
                    ...q,
                    question: detail.question.questionText,
                    answer: detail.content || '',
                    limit: detail.question.maxChars
                } : q));
                setCurrentVersionId(versionId);
            }
        } catch (error) {
            console.error("Failed to load version detail:", error);
        }
    };

    const handleAnswerChange = (e) => {
        const newText = e.target.value;
        setQuestions(prev => prev.map(q => q.id === activeTab ? { ...q, answer: newText } : q));
    };

    const handleRepoSelect = (singleAnalysisId) => {
        setSelectedRepoId(singleAnalysisId);
        setIsRepoOpen(false);
    };

    const handleAnalyze = async () => {
        if (!selectedRepoId) return toast.warning('레포지토리를 선택해주세요.');

        try {
            setQuestions(prev => prev.map(q => q.id === activeTab ? { ...q, isAnalyzing: true } : q));
            const data = await getSingleAnalysisDetail(selectedRepoId);

            if (data.data) {
                const detail = data.data;
                // Extract keywords from frameworks and coreFeatures
                const frameworks = Array.isArray(detail.frameworks) ? detail.frameworks : [];
                const features = detail.coreFeatures?.coreFeatureList?.map(f => f.featureName) || [];
                const allKeywords = [...new Set([...frameworks, ...features])].slice(0, 10);

                setQuestions(prev => prev.map(q => q.id === activeTab ? {
                    ...q,
                    keywords: allKeywords,
                    isAnalyzing: false
                } : q));
                toast.success('레포지토리 분석이 완료되었습니다.');
            }
        } catch (error) {
            console.error("Analysis failed:", error);
            toast.error("분석에 실패했습니다.");
            setQuestions(prev => prev.map(q => q.id === activeTab ? { ...q, isAnalyzing: false } : q));
        }
    };

    const handleAskBaekgu = () => {
        if (!baekguQuery.trim()) return;
        toast.info('백구에게 물어보기 기능은 준비 중입니다.');
        setBaekguQuery('');
    };

    const handleSave = async () => {
        if (!coverLetterId || !activeTab) {
            toast.warn("자소서 정보를 불러오는 중입니다.");
            return;
        }

        if (!currentVersionId) {
            toast.info("레포지토리 분석을 실행하여 첫 번째 버전을 생성해주세요.", {
                autoClose: 4000
            });
            return;
        }

        try {
            await updateAnswerContent(coverLetterId, activeTab, currentVersionId, activeQ.answer);
            toast.success("성공적으로 저장되었습니다.");

            // 마지막 수정 시간 업데이트
            setModifiedAt(new Date().toISOString());

            setHistory(prev => {
                const qHistory = prev[activeTab];
                if (!qHistory) return prev;
                const newItems = qHistory.items.map(item =>
                    item.id === currentVersionId ? { ...item, date: new Date().toLocaleString() } : item
                );
                return { ...prev, [activeTab]: { ...qHistory, items: newItems } };
            });
        } catch (error) {
            console.error("Failed to save answer:", error);
            toast.error("저장에 실패했습니다.");
        }
    };

    const handleDeleteVersion = (e, index) => {
        e.stopPropagation();
        alert('삭제 기능은 백엔드 준비 중입니다.');
    };

    const selectedRepoName = analyzedRepos.find(r => r.id === selectedRepoId)?.name || '레포 선택';

    return (
        <div className="min-h-screen bg-[#F5F5F5] pt-20 pb-10 px-4 md:px-8 font-sans">
            <div className="max-w-[1600px] mx-auto">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-2xl font-bold text-gray-900">
                        {coverLetterName || `${job?.companyName || '자기소개서'} - ${job?.recruitTitle || '작성'}`}
                    </h1>
                </div>

                <div className="flex flex-col lg:flex-row gap-6">
                    <div className="flex-1 flex flex-col">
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

                        <div className="bg-white rounded-lg rounded-tl-none shadow-sm border border-gray-200 p-8 flex flex-col h-[700px] relative">
                            {isLoading ? (
                                <div className="flex-1 flex items-center justify-center text-gray-400">불러오는 중...</div>
                            ) : (
                                <>
                                    <h3 className="text-lg font-bold text-gray-800 mb-6 border-b border-gray-100 pb-4">
                                        문항 {questions.findIndex(q => q.id === activeTab) + 1}. {activeQ.question}
                                        {activeQ.limit && <span className="text-sm text-gray-500 font-normal ml-2">({activeQ.limit}자)</span>}
                                    </h3>

                                    <div className="flex-1 relative mb-6">
                                        <div className="absolute inset-0 border border-dashed border-gray-300 rounded-lg p-6 bg-[#FAFAFA]/50">
                                            {!currentVersionId && (
                                                <div className="text-center text-gray-400 text-sm leading-relaxed absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-3/4">
                                                    <p className="mb-2">🔍 레포지토리 분석을 먼저 실행해주세요</p>
                                                    <p className="text-xs">AI 분석 결과를 기반으로 답변을 작성할 수 있습니다</p>
                                                </div>
                                            )}
                                            <textarea
                                                className="w-full h-full bg-transparent resize-none outline-none text-gray-800 leading-relaxed custom-scrollbar relative z-10"
                                                value={activeQ.answer}
                                                onChange={handleAnswerChange}
                                                spellCheck="false"
                                                disabled={!currentVersionId}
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
                                </>
                            )}
                        </div>
                    </div>

                    <div className="w-full lg:w-[350px] flex flex-col gap-6 lg:mt-9">
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                            <h3 className="font-bold text-base text-gray-900 mb-4">레포지토리 선택</h3>
                            <div className="flex gap-2 mb-4">
                                <Dropdown
                                    title={selectedRepoName}
                                    options={analyzedRepos.map(r => r.name)}
                                    selectedValue={selectedRepoName}
                                    isOpen={isRepoOpen}
                                    onToggle={() => setIsRepoOpen(!isRepoOpen)}
                                    onSelect={(name, val) => {
                                        const repo = analyzedRepos.find(r => r.name === val);
                                        if (repo) handleRepoSelect(repo.id);
                                    }}
                                    className="flex-1 w-full"
                                />
                                <button
                                    onClick={handleAnalyze}
                                    disabled={activeQ.isAnalyzing || analyzedRepos.length === 0}
                                    className={`px-4 py-2 bg-black text-white rounded text-sm font-medium hover:bg-gray-800 whitespace-nowrap transition-all ${activeQ.isAnalyzing || analyzedRepos.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                                >
                                    {activeQ.isAnalyzing ? '분석 중...' : '분석'}
                                </button>
                            </div>
                        </div>

                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 min-h-[140px]">
                            <h4 className="font-bold text-gray-900 mb-4 text-base">추천 키워드</h4>
                            {activeQ.keywords && activeQ.keywords.length > 0 ? (
                                <div className="flex gap-2 flex-wrap">
                                    {activeQ.keywords.map((k, i) => (
                                        <span key={i} className="bg-gray-100 px-3 py-2 rounded text-sm font-medium text-gray-700 leading-snug hover:bg-gray-200 transition-colors cursor-default">
                                            # {k}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex items-center justify-center h-20 text-center">
                                    <p className="text-gray-400 text-sm">
                                        레포지토리 분석을 실행하면,<br />
                                        관련된 추천 키워드가 표시됩니다.
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 flex-1 min-h-[300px] flex flex-col">
                            <h3 className="font-bold text-base text-gray-900 mb-4 flex items-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                기록 ({currentHistory.length})
                            </h3>
                            <div className="flex flex-col gap-3 max-h-[350px] overflow-y-auto custom-scrollbar pr-1">
                                {currentHistory.length === 0 ? (
                                    <p className="text-gray-400 text-sm text-center py-4">저장된 기록이 없습니다.</p>
                                ) : (
                                    currentHistory.map((h, idx) => (
                                        <div
                                            key={h.id}
                                            className={`flex items-center justify-between p-3 rounded group hover:bg-gray-100 transition-colors cursor-pointer ${currentVersionId === h.id ? 'bg-blue-50 border border-blue-100' : 'bg-gray-50'}`}
                                            onClick={() => {
                                                if (currentVersionId !== h.id) {
                                                    if (window.confirm(`${h.version} 내용을 불러오시겠습니까?`)) {
                                                        loadVersionDetail(h.id);
                                                    }
                                                }
                                            }}
                                        >
                                            <div>
                                                <p className="font-bold text-sm text-gray-800">{h.version}</p>
                                                <p className="text-xs text-gray-400 mt-0.5">{h.date}</p>
                                            </div>
                                            {/* Deletion withheld until backend ready */}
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
