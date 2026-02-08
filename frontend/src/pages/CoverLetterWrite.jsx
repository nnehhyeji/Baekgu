import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Dropdown from '../components/common/Dropdown';
import {
    getCoverLetterQuestions,
    getQuestionDetail,
    getAnswerVersions,
    getAnswerVersionDetail,
    updateAnswerContent,
    createCoverLetterDraft,
    reviseCoverLetter,
    deleteAnswerVersion
} from '../api/coverLetterApi';
import { getJobPostingDetail } from '../api/jobApi';
import { getAnalyzedRepositories } from '../api/gitApi';
import { getSingleAnalysisDetail } from '../api/aiApi';
import { toast } from 'react-toastify';
import useAuthStore from '../store/useAuthStore';
import useModalStore from '../store/useModalStore';
import { HelpCircle } from 'lucide-react';
import baekguLoading from '../assets/images/baekgu_loading.svg';

const CoverLetterWrite = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { job, coverLetterId } = location.state || {};
    const { user, syncUser } = useAuthStore();
    const { openConfirm } = useModalStore();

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
    const [targetRepoName, setTargetRepoName] = useState(null); // 로드된 버전의 레포 이름 (동기화용)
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
            } catch (error) {
                console.error("Failed to fetch initial data:", error);
                // coverLetterId만 500 에러 시 토스트 표시
                if (coverLetterId) {
                    toast.error("자소서 정보를 불러오는데 실패했습니다.");
                }
            }

            // Fetch Analyzed Repos (Always run this, independent of coverLetterId or job)
            try {
                console.log('Fetching analyzed repos...');
                const repoData = await getAnalyzedRepositories();
                console.log('Analyzed Repos Response:', repoData);

                if (repoData.data && repoData.data.analysisGithubRepositoryList) {
                    const repos = repoData.data.analysisGithubRepositoryList.map(r => ({
                        id: r.singleAnalysisId,
                        name: r.repoFullName,
                        url: r.repoUrl
                    }));
                    console.log('Mapped Repos:', repos);
                    setAnalyzedRepos(repos);

                    if (repos.length === 0) {
                        toast.info("리포트 분석을 먼저 생성해주세요.");
                        navigate('/ai-reports');
                        return;
                    }
                } else {
                    console.warn('Unexpected repo data structure:', repoData);
                }
            } catch (repoError) {
                // Analyzed repos are optional, silently fail
                console.warn("Could not load analyzed repositories:", repoError);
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
                        content: '',
                        keywords: [] // 나중에 상세 조회 시 채워질 예정
                    }));

                    setHistory(prev => {
                        const existingItems = prev[activeTab]?.items || [];
                        const mergedVersions = versions.map(v => {
                            const existing = existingItems.find(e => e.id === v.id);
                            return existing ? { ...v, content: existing.content, keywords: existing.keywords } : v;
                        });
                        return {
                            ...prev,
                            [activeTab]: {
                                items: mergedVersions,
                                nextVersion: mergedVersions.length + 1
                            }
                        };
                    });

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

    // 3. 레포지토리 목록과 타겟 이름이 매칭되면 선택 상태 업데이트 (별도 동기화 로직)
    useEffect(() => {
        if (targetRepoName && analyzedRepos.length > 0) {
            const matchingRepo = analyzedRepos.find(r => r.name === targetRepoName);
            if (matchingRepo) {
                setSelectedRepoId(matchingRepo.id);
                // 매칭 후 타겟 초기화 (재실행 방지, 필요 시 유지할 수 있으나 보통 초기화가 깔끔)
                setTargetRepoName(null);
            }
        }
    }, [targetRepoName, analyzedRepos]);

    const loadVersionDetail = async (versionId) => {
        if (!coverLetterId || !activeTab || !versionId) return;
        try {
            const data = await getAnswerVersionDetail(coverLetterId, activeTab, versionId);
            if (data.data) {
                const detail = data.data;

                // 1. 해당 버전의 레포지토리를 찾아 선택 상태로 변경
                // targetRepoName 상태를 설정하여 useEffect에서 동기화되도록 함
                if (detail.repoFullName) {
                    setTargetRepoName(detail.repoFullName);
                }

                const keywords = detail.appealPoint || [];

                setQuestions(prev => prev.map(q => q.id === activeTab ? {
                    ...q,
                    question: detail.question.questionText,
                    answer: detail.content || '',
                    limit: detail.question.maxChars,
                    keywords: keywords // 2. 키워드 업데이트
                } : q));
                setCurrentVersionId(versionId);

                // 3. 히스토리에도 해당 버전의 키워드 저장 (나중에 다시 불러올 때 사용)
                setHistory(prev => ({
                    ...prev,
                    [activeTab]: {
                        ...prev[activeTab],
                        items: prev[activeTab].items.map(item =>
                            item.id === versionId ? { ...item, keywords } : item
                        )
                    }
                }));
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

        // 크레딧 체크 (초안 작성: 2000)
        if (user?.userCredit < 2000) {
            toast.error("크레딧이 부족합니다.");
            navigate('/mypage/credit');
            return;
        }

        try {
            setQuestions(prev => prev.map(q => q.id === activeTab ? { ...q, isAnalyzing: true } : q));

            // 기존: getSingleAnalysisDetail (단순 키워드 조회) -> 변경: createCoverLetterDraft (초안 생성)
            const payload = {
                singleAnalysisId: selectedRepoId,
                content: null,
                userPrompt: baekguQuery || null // 백구에게 물어보기 입력값을 프롬프트로 사용
            };

            const response = await createCoverLetterDraft(coverLetterId, activeTab, payload);

            if (response.data) {
                const result = response.data; // { content, appealPoint, versionName, ... }
                const keywords = result.appealPoint || [];

                // 1. 키워드 업데이트 (appealPoint)
                setQuestions(prev => prev.map(q => q.id === activeTab ? {
                    ...q,
                    keywords: keywords,
                    answer: result.content || '', // 2. 답변 본문 업데이트
                    isAnalyzing: false
                } : q));

                // 3. 히스토리(버전) 추가 및 현재 버전 설정
                if (result.versionName) {
                    // 새 버전 객체 생성 (키워드 포함)
                    const newVersion = {
                        id: result.versionId || Date.now(), // ID가 없으면 임시 ID (API 응답 확인 필요)
                        version: `version ${result.versionName}`,
                        date: new Date().toLocaleString(),
                        content: result.content,
                        keywords: keywords // 해당 버전의 키워드 저장
                    };

                    setHistory(prev => {
                        const currentItems = prev[activeTab]?.items || [];
                        return {
                            ...prev,
                            [activeTab]: {
                                items: [...currentItems, newVersion],
                                nextVersion: (prev[activeTab]?.nextVersion || 1) + 1
                            }
                        };
                    });

                    // 히스토리 목록 재조회
                    try {
                        const historyRes = await getAnswerVersions(coverLetterId, activeTab);
                        if (historyRes.data && historyRes.data.answerVersions) {
                            const versions = historyRes.data.answerVersions.map(v => ({
                                id: v.versionId,
                                version: `version ${v.versionName}`,
                                date: new Date(v.modifiedAt).toLocaleString(),
                                content: '', // 목록엔 content가 없을 수 있음
                                keywords: [] // 상세 조회 시 채워질 예정
                            }));

                            setHistory(prev => {
                                const existingItems = prev[activeTab]?.items || [];
                                const mergedVersions = versions.map(v => {
                                    const existing = existingItems.find(e => e.id === v.id);
                                    return existing ? { ...v, content: existing.content, keywords: existing.keywords } : v;
                                });
                                return {
                                    ...prev,
                                    [activeTab]: {
                                        items: mergedVersions,
                                        nextVersion: mergedVersions.length + 1
                                    }
                                };
                            });

                            // 방금 생성된 버전(가장 마지막)으로 선택
                            if (versions.length > 0) {
                                const lastVer = versions[versions.length - 1];
                                setCurrentVersionId(lastVer.id);
                            }
                        }
                    } catch (hErr) {
                        console.error("히스토리 재조회 실패", hErr);
                    }
                }

                toast.success('AI 초안 생성이 완료되었습니다.');
                syncUser(true);
            }
        } catch (error) {
            console.error("Analysis failed:", error);
            setQuestions(prev => prev.map(q => q.id === activeTab ? { ...q, isAnalyzing: false } : q));

            const errorCode = error.response?.data?.errorCode;
            if (errorCode === 'USER_NOT_FOUND') {
                toast.error("유저 정보를 찾을 수 없습니다.");
            } else {
                toast.error("초안 생성에 실패했습니다.");
            }
        }
    };

    const handleAskBaekgu = async () => {
        if (!baekguQuery.trim()) return;

        // 1. Validation
        if (!selectedRepoId) {
            toast.warning('레포지토리를 선택해주세요.');
            return;
        }

        if (!currentVersionId || !activeQ.answer) {
            toast.warning('수정할 자소서 내용이 없습니다. 먼저 초안을 생성해주세요.');
            return;
        }

        // 크레딧 체크 (내용 수정: 1000)
        if (user?.userCredit < 1000) {
            toast.error("크레딧이 부족합니다.");
            navigate('/mypage/credit');
            return;
        }

        try {
            // 로딩 상태 (아이콘 회전 등 UI 표시를 위해 isAnalyzing 사용 가능)
            setQuestions(prev => prev.map(q => q.id === activeTab ? { ...q, isAnalyzing: true } : q));

            const payload = {
                singleAnalysisId: selectedRepoId,
                content: activeQ.answer, // 현재 작성된 내용을 보냄
                userPrompt: baekguQuery
            };

            const response = await reviseCoverLetter(coverLetterId, activeTab, payload);

            if (response.data) {
                const result = response.data;
                const keywords = result.appealPoint && result.appealPoint.length > 0 ? result.appealPoint : activeQ.keywords;

                // 2. 결과 반영
                // - answer 업데이트
                // - keywords는 기존 유지 (API가 빈 배열을 줄 수 있음)
                // - history 추가
                setQuestions(prev => prev.map(q => q.id === activeTab ? {
                    ...q,
                    answer: result.content || q.answer,
                    keywords: keywords, // 키워드 유지 또는 업데이트
                    isAnalyzing: false
                } : q));

                // 3. 히스토리(버전) 추가 (키워드 포함)
                if (result.versionName) {
                    const newVersion = {
                        id: result.versionId || Date.now(),
                        version: `version ${result.versionName}`,
                        date: new Date().toLocaleString(),
                        content: result.content,
                        keywords: keywords // 해당 버전의 키워드 저장
                    };

                    setHistory(prev => {
                        const currentItems = prev[activeTab]?.items || [];
                        return {
                            ...prev,
                            [activeTab]: {
                                items: [...currentItems, newVersion],
                                nextVersion: (prev[activeTab]?.nextVersion || 1) + 1
                            }
                        };
                    });

                    // 히스토리 목록 재조회 (안전성 확보)
                    try {
                        const historyRes = await getAnswerVersions(coverLetterId, activeTab);
                        if (historyRes.data && historyRes.data.answerVersions) {
                            const versions = historyRes.data.answerVersions.map(v => ({
                                id: v.versionId,
                                version: `version ${v.versionName}`,
                                date: new Date(v.modifiedAt).toLocaleString(),
                                content: '',
                                keywords: [] // 상세 조회 시 채워질 예정
                            }));
                            setHistory(prev => {
                                const existingItems = prev[activeTab]?.items || [];
                                const mergedVersions = versions.map(v => {
                                    const existing = existingItems.find(e => e.id === v.id);
                                    return existing ? { ...v, content: existing.content, keywords: existing.keywords } : v;
                                });
                                return {
                                    ...prev,
                                    [activeTab]: {
                                        items: mergedVersions,
                                        nextVersion: mergedVersions.length + 1
                                    }
                                };
                            });
                            if (versions.length > 0) {
                                setCurrentVersionId(versions[versions.length - 1].id);
                            }
                        }
                    } catch (hErr) { console.error("히스토리 재조회 실패", hErr); }
                }

                toast.success('자소서 수정이 완료되었습니다.');
                syncUser(true);
                setBaekguQuery(''); // 질문창 초기화
            }

        } catch (error) {
            console.error("Revision failed:", error);
            setQuestions(prev => prev.map(q => q.id === activeTab ? { ...q, isAnalyzing: false } : q));
            const errorCode = error.response?.data?.errorCode;
            if (errorCode === 'USER_NOT_FOUND') {
                toast.error("유저 정보를 찾을 수 없습니다.");
            } else {
                toast.error("자소서 수정에 실패했습니다.");
            }
        }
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

    const handleDeleteVersion = async (e, versionId) => {
        e.stopPropagation();
        openConfirm({
            title: "버전 삭제",
            message: "정말 이 버전을 삭제하시겠습니까?",
            onConfirm: async () => {
                try {
                    await deleteAnswerVersion(coverLetterId, activeTab, versionId);

                    // UI 업데이트: 히스토리 목록에서 제거
                    setHistory(prev => {
                        const qHistory = prev[activeTab];
                        if (!qHistory) return prev;

                        const newItems = qHistory.items.filter(item => item.id !== versionId);
                        return { ...prev, [activeTab]: { ...qHistory, items: newItems } };
                    });

                    // 현재 보고 있던 버전이 삭제된 경우 처리
                    if (currentVersionId === versionId) {
                        // 남은 버전 중 가장 마지막 버전 로드, 없으면 초기화
                        setHistory(prev => {
                            const remaining = prev[activeTab]?.items || [];
                            if (remaining.length > 0) {
                                const lastVer = remaining[remaining.length - 1];
                                loadVersionDetail(lastVer.id);
                            } else {
                                setCurrentVersionId(null);
                                setQuestions(prev => prev.map(q => q.id === activeTab ? { ...q, answer: '' } : q));
                            }
                            return prev;
                        });
                    }
                    toast.success("버전이 삭제되었습니다.");
                } catch (error) {
                    console.error("Failed to delete version:", error);
                    toast.error("삭제에 실패했습니다.");
                }
            }
        });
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
                                        <div className="absolute inset-0 border border-dashed border-gray-300 rounded-lg p-6 bg-[#FAFAFA]/50 overflow-hidden">
                                            {/* AI Loading Overlay */}
                                            {activeQ.isAnalyzing && (
                                                <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] z-30 flex flex-col items-center justify-center">
                                                    <div className="relative flex items-center justify-center mb-6">
                                                        {/* 파동 효과 */}
                                                        <div className="absolute w-16 h-16 bg-[#C3C3C3]/30 rounded-full animate-ping"></div>

                                                        {/* 백구 로딩 이미지 */}
                                                        <img
                                                            src={baekguLoading}
                                                            className="w-16 h-16 relative z-10"
                                                            alt="loading"
                                                        />
                                                    </div>
                                                    <div className="text-center space-y-1">
                                                        <p className="text-gray-600 font-bold text-base tracking-tight animate-pulse">
                                                            AI가 최적의 자소서를 작성 중입니다
                                                        </p>
                                                        <p className="text-gray-400 text-xs font-medium">
                                                            조금만 기다려 주시면 완성됩니다.
                                                        </p>
                                                    </div>
                                                </div>
                                            )}

                                            {!currentVersionId && !activeQ.isAnalyzing && (
                                                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-3/4 text-center text-gray-400 text-sm leading-relaxed">
                                                    <p className="mb-2 flex items-center justify-center gap-2">
                                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                                                        </svg>
                                                        레포지토리 분석을 먼저 실행해주세요
                                                    </p>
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
                                        <div className="flex items-center gap-3">
                                            {/* Ask Baekgu Input - Shortened */}
                                            <div className="relative flex-1">
                                                <input
                                                    type="text"
                                                    value={baekguQuery}
                                                    maxLength={100}
                                                    onChange={(e) => setBaekguQuery(e.target.value)}
                                                    onKeyDown={(e) => e.key === 'Enter' && handleAskBaekgu()}
                                                    placeholder="자기소개서 작성에 참고할 내용을 입력하세요"
                                                    className="w-full pl-6 pr-24 py-4 bg-white border border-gray-200 rounded-full shadow-sm focus:border-gray-500 focus:ring-1 focus:ring-gray-500 outline-none transition-all placeholder-gray-400 text-sm text-center"
                                                />
                                                <span className="absolute right-14 top-1/2 transform -translate-y-1/2 text-xs text-gray-400 font-medium">
                                                    {baekguQuery.length}/100
                                                </span>
                                                <button
                                                    onClick={handleAskBaekgu}
                                                    className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-blue-600 transition-colors"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                                                    </svg>
                                                </button>
                                            </div>

                                            {/* Help Box with Tooltip */}
                                            <div className="relative group">
                                                <div className="w-[54px] h-[54px] bg-white border border-gray-200 rounded-xl flex items-center justify-center cursor-help shadow-sm hover:bg-gray-50 transition-all">
                                                    <HelpCircle size={24} className="text-gray-400" />
                                                </div>

                                                {/* Tooltip Content */}
                                                <div className="absolute bottom-full right-0 mb-4 w-[420px] p-5 bg-black/90 backdrop-blur-sm border border-white/10 rounded-2xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.3)] invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0 z-[100]">
                                                    <div className="flex items-center gap-2 mb-3 border-b border-white/10 pb-2">
                                                        <span className="text-sm font-bold text-white uppercase tracking-wider">작성 가이드라인</span>
                                                    </div>
                                                    <ul className="space-y-2.5">
                                                        {[
                                                            "· 강조할 기술과 사용한 이유를 함께 적어보세요.",
                                                            "· 강조할 내용과 결과로 무엇이 달라졌는지를 적어보세요.",
                                                            "· 단순 설명보다 내가 무엇을 했는지가 드러나게 작성하세요.",
                                                            "· 역량 나열보다 어떤 일을 할 수 있는지를 중심으로 요청하세요.",
                                                            "· 넣고 싶지 않은 표현이나 빼고 싶은 분위기도 적어보세요.",
                                                            "· 문항별로 가장 잘 드러나는 레포지토리를 선택해 보세요."
                                                        ].map((text, i) => (
                                                            <li key={i} className="group/item">
                                                                <span className="text-[13px] text-white/90 leading-snug group-hover/item:text-white transition-colors">
                                                                    {text}
                                                                </span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                    {/* Tooltip Arrow */}
                                                    <div className="absolute top-full right-6 w-3 h-3 bg-black/90 border-r border-b border-white/10 rotate-45 -translate-y-[6px]"></div>
                                                </div>
                                            </div>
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
                                <div className="flex-1 min-w-0 w-full">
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
                                        activeClass="bg-black text-white border-transparent"
                                        inactiveBorderClass="border-gray-700"
                                        inactiveTextClass="text-gray-700"
                                        hoverClass="hover:bg-gray-50"
                                        optionHoverClass="hover:text-black hover:bg-gray-100"
                                        optionSelectedClass="font-bold text-black bg-gray-100"
                                        centerText={true}
                                    />
                                </div>
                                <button
                                    onClick={handleAnalyze}
                                    disabled={activeQ.isAnalyzing || analyzedRepos.length === 0}
                                    className={`px-4 py-2 bg-black text-white rounded text-sm font-medium hover:bg-gray-800 whitespace-nowrap transition-all ${activeQ.isAnalyzing || analyzedRepos.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                                >
                                    {activeQ.isAnalyzing ? '초안 생성 중...' : '초안 생성'}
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
                                                    openConfirm({
                                                        title: "버전 불러오기",
                                                        message: `${h.version} 내용을 불러오시겠습니까? 작성 중인 내용이 덮어씌워질 수 있습니다.`,
                                                        onConfirm: () => {
                                                            loadVersionDetail(h.id);
                                                        }
                                                    });
                                                }
                                            }}
                                        >
                                            <div>
                                                <p className="font-bold text-sm text-gray-800">{h.version}</p>
                                                <p className="text-xs text-gray-400 mt-0.5">{h.date}</p>
                                            </div>
                                            <button
                                                onClick={(e) => handleDeleteVersion(e, h.id)}
                                                className="opacity-0 group-hover:opacity-100 p-1.5 text-gray-400 hover:text-red-500 transition-all"
                                                title="버전 삭제"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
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
