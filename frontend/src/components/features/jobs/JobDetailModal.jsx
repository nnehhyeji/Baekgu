
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../../store/useAuthStore';
import jobDetailImg from '../../../assets/job_detail_example.png';
import BookmarkPopover from './BookmarkPopover';
import { createFolder, addBookmark, removeBookmark, getFoldersWithBookmarkStatus } from '../../../api/bookmarkApi';
import { joinChatRoom, getChatRooms, getChatMessages } from '../../../api/chatApi';
import { getJobPostingDetail, getJobPostingRecommendation } from '../../../api/jobApi';
import { createCoverLetter } from '../../../api/coverLetterApi';
import { formatMessageTime } from '../../../utils/dateUtils';
import { toast } from 'react-toastify';
import { convertCompanyType, convertCareerType, convertEmploymentType } from '../../../utils/jobUtils';
import useModalStore from '../../../store/useModalStore';

const JobDetailModal = ({ job, onClose }) => {
    const { openConfirm } = useModalStore();
    // 상세 정보 상태 (초기값은 목록에서 받은 job, 조회 후 업데이트됨)
    const [detailJob, setDetailJob] = useState(job);
    const [recommendationInfo, setRecommendationInfo] = useState(null); // 추천 정보 상태
    const [isRecLoading, setIsRecLoading] = useState(false); // 추천 로딩 상태

    // 목록 정보(job prop) 변경 시 상태 동기화
    useEffect(() => {
        setDetailJob(job);
    }, [job]);

    // 북마크 관련 상태
    const [selectedFolderIds, setSelectedFolderIds] = useState([]); // 선택된 폴더 ID 목록
    const [isFolderSelectOpen, setIsFolderSelectOpen] = useState(false); // 팝오버 열림/닫힘 상태

    // 폴더 목록 상태
    const [folders, setFolders] = useState([]);
    const [chatRoom, setChatRoom] = useState(null);
    const [recentMessages, setRecentMessages] = useState([]);

    // 파생 상태: 하나라도 선택되어 있으면 북마크 된 것으로 간주
    const isBookmarked = selectedFolderIds.length > 0;

    const [showScrollTop, setShowScrollTop] = useState(false);
    const { user } = useAuthStore();
    const userName = user?.nickname || user?.name || 'Jerry';
    const userId = user?.userId || user?.id; // 의존성 최적화를 위한 ID 추출
    const modalContentRef = useRef(null);
    const chatContainerRef = useRef(null); // 채팅 스크롤 제어용 Ref
    const navigate = useNavigate();

    // 1. [공통] 채팅 메시지 조회 (로그인 여부 무관, API 호출)
    useEffect(() => {
        const fetchMessages = async () => {
            const jobId = job?.jobPostingId || job?.postingId || job?.id;
            if (!jobId) return;

            try {
                // "공고 상세에서는 권한 체크 없이 채팅 히스토리 조회 가능" 가정
                const msgRes = await getChatMessages(jobId);
                const msgData = msgRes.data || msgRes;
                const msgs = msgData.chatMessageResponseDtos || [];

                // 최신순으로 온 데이터를 6개만 자르고, 시간순(reverse)으로 정렬하여 표시
                setRecentMessages(msgs.slice(0, 6).reverse());
            } catch (error) {
                setRecentMessages([]);
            }
        };

        fetchMessages();
    }, [job?.jobPostingId, job?.postingId, job?.id]);

    // 2. [로그인 전용] 내 채팅방 참여 여부 확인
    useEffect(() => {
        const checkMyRoom = async () => {
            const jobId = job?.jobPostingId || job?.postingId || job?.id;
            if (!userId || !jobId) {
                setChatRoom(null);
                return;
            }

            try {
                const res = await getChatRooms();
                const data = res.data || res;
                const rooms = data.chatRoomResponseDtos || data.chatRoomRequestDtos || data || [];

                // 현재 공고에 해당하는 채팅방 찾기
                const myRoom = Array.isArray(rooms)
                    ? rooms.find(r => String(r.jobPostingDto?.jobPostingId) === String(jobId))
                    : null;

                setChatRoom(myRoom);
            } catch (error) {
                console.error("채팅방 목록 확인 실패:", error);
            }
        };

        checkMyRoom();
    }, [userId, job?.jobPostingId, job?.postingId, job?.id]);

    // 채팅 메시지 로드 시 스크롤을 맨 아래(최신 메시지)로 이동
    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [recentMessages]);


    const handleSiteClick = () => {
        const url = detailJob?.careerSiteUrl;
        if (url && url !== 'null' && url !== 'undefined') {
            window.open(url, '_blank', 'noopener,noreferrer');
        } else {
            toast.error('채용 사이트 주소가 존재하지 않습니다.');
        }
    };

    const handleResumeClick = async () => {
        if (user?.userRole === 'USER') {
            toast.error("Git 계정을 연동한 후 이용해 주세요.");
            navigate('/mypage');
            return;
        }

        if (!userId) {
            openConfirm({
                message: '로그인이 필요한 서비스입니다.\n로그인 페이지로 이동하시겠습니까?',
                onConfirm: () => navigate('/login')
            });
            return;
        }

        const jobId = job.jobPostingId || job.postingId || job.id;
        try {
            let coverLetterId;

            // 이미 작성중인 자소서가 있으면 바로 이동
            if (detailJob.myCoverLetterId) {
                coverLetterId = detailJob.myCoverLetterId;
                console.log('기존 자소서로 이동:', coverLetterId);
            } else {
                // 없으면 새로 생성
                const response = await createCoverLetter(jobId);
                coverLetterId = response.data?.coverLetterId || response.coverLetterId;
                console.log('자소서 새로 생성:', coverLetterId);
            }

            // 자소서 작성 페이지로 이동
            navigate(`/cover-letter/write`, {
                state: {
                    job: job || detailJob,
                    coverLetterId: coverLetterId
                }
            });
        } catch (error) {
            console.error("자소서 생성 실패:", error);

            // 깃허브 계정 연동 필요 에러 처리
            const errorCode = error.response?.data?.errorCode;
            if (errorCode === 'IS_NOT_GITHUB_USER') {
                openConfirm({
                    message: '자기소개서 작성을 위해서는 GitHub 계정 연동이 필요합니다.\n마이페이지로 이동하여 연동하시겠습니까?',
                    onConfirm: () => navigate('/mypage')
                });
            }
            // 409: 이미 존재하는 자소서 - 에러 응답에서 coverLetterId 추출
            else if (error.response?.status === 409) {
                const existingId = error.response?.data?.data?.coverLetterId;
                if (existingId) {
                    console.log('409 에러, 기존 자소서로 이동:', existingId);
                    navigate(`/cover-letter/write`, {
                        state: {
                            job: job || detailJob,
                            coverLetterId: existingId
                        }
                    });
                } else {
                    toast.error("이미 작성중인 자소서가 있습니다. 목록에서 확인해주세요.");
                }
            }
            else {
                toast.error("자소서 생성에 실패했습니다.");
            }
        }
    };

    // 채팅 참여 핸들러
    const handleJoinChat = async () => {
        if (!userId) {
            openConfirm({
                message: '로그인이 필요합니다.\n로그인 페이지로 이동하시겠습니까?',
                onConfirm: () => navigate('/login')
            });
            return;
        }

        const jobId = job.jobPostingId || job.postingId || job.id;
        try {
            await joinChatRoom(jobId);
            navigate('/chat', { state: { targetJobId: jobId } });
        } catch (error) {
            console.error("채팅방 참여 실패:", error);
            // 400 or 409: 이미 참여중일 가능성 -> 채팅 페이지로 이동
            if (error.response?.status === 400 || error.response?.status === 409) {
                navigate('/chat', { state: { targetJobId: jobId } });
            } else {
                toast.error("채팅방 입장에 실패했습니다.");
            }
        }
    };

    // 날짜 포맷팅 함수 (예: 2026년 1월 23일 00:00)
    const formatDateTime = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const hour = date.getHours().toString().padStart(2, '0');
        const minute = date.getMinutes().toString().padStart(2, '0');
        return `${year}년 ${month}월 ${day}일 ${hour}:${minute} `;
    };

    // D-Day 계산 함수
    const calculateDDay = (endDateString) => {
        if (!endDateString) return null;
        const today = new Date();
        const end = new Date(endDateString);

        // 1. 오늘 마감 확인 (시간 제외 날짜만 비교)
        const isSameDay = today.getFullYear() === end.getFullYear() &&
            today.getMonth() === end.getMonth() &&
            today.getDate() === end.getDate();

        if (isSameDay) return '오늘 마감';

        // 2. 마감 여부 확인
        if (end < today) return '마감';

        // 3. 남은 일수 계산
        const diffTime = end - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        return `${diffDays}일 남음`;
    };

    // 1. 초기 데이터 로딩 (상세 조회 + 폴더 목록)
    const fetchedRef = useRef(false); // Double fetch prevention (Strict Mode)

    const fetchInitialData = useCallback(async () => {
        const jobId = job.jobPostingId || job.postingId || job.id;
        if (!jobId) return;

        try {
            // A. 상세 정보 조회 (조회수 증가 및 최신 북마크 카운트 확인용)
            try {
                const detailResponse = await getJobPostingDetail(jobId);
                if (detailResponse && detailResponse.data && detailResponse.data.data) {
                    const d = detailResponse.data.data;
                    setDetailJob(prev => ({
                        ...prev,
                        ...d,
                        // 필드 매핑 보완: API에서 전달받은 값 우선, 없으면 이전 값 유지
                        id: d.jobPostingId || d.postingId || d.id || prev.id,
                        companyName: d.companyName || prev.companyName || prev.company,
                        recruitTitle: d.recruitTitle || d.title || prev.recruitTitle || prev.title,
                        companyType: d.companyType || prev.companyType,
                        careerType: d.careerType || prev.careerType,
                        employmentType: d.employmentType || prev.employmentType,
                        viewCount: d.viewCount ?? prev.viewCount,
                        bookmarkCount: d.bookmarkCount ?? prev.bookmarkCount
                    }));
                }
            } catch (err) {
                console.error("상세 정보 조회 실패:", err);
            }

            // B. 해당 공고의 북마크 상태를 포함한 폴더 목록 가져오기
            if (userId) {
                const folderList = await getFoldersWithBookmarkStatus(jobId);

                if (Array.isArray(folderList)) {
                    // UI용 데이터 매핑
                    const mappedFolders = folderList.map(folder => ({
                        id: folder.folderId,
                        name: folder.folderName,
                        checked: folder.isBookmarked
                    }));
                    setFolders(mappedFolders);

                    // 현재 북마크된 폴더 ID들 추출
                    const bookmarkedIds = folderList
                        .filter(f => f.isBookmarked)
                        .map(f => f.folderId);
                    setSelectedFolderIds(bookmarkedIds);
                }
            } else {
                setFolders([]);
                setSelectedFolderIds([]);
            }

            // D. 추천 정보 가져오기 (로그인 시에만)
            if (userId && user?.userRole !== 'USER') {
                setIsRecLoading(true);
                try {
                    // 1. 먼저 리포트 리스트를 조회하여 리포트가 있는지 확인 (404 콘솔 에러 방지용)
                    const { getAiAnalysisList } = await import('../../../api/aiApi');
                    const reportListRes = await getAiAnalysisList(0, 1);
                    const reports = reportListRes?.data?.customUserReports || [];

                    if (reports.length > 0) {
                        // 2. 리포트가 있는 경우에만 추천 API 호출
                        const recRes = await getJobPostingRecommendation(jobId);
                        if (recRes && recRes.data && recRes.data.data) {
                            setRecommendationInfo(recRes.data.data);
                        }
                    } else {
                        // 3. 리포트가 없는 경우 호출하지 않고 상태만 설정
                        setRecommendationInfo({ noReport: true });
                    }
                } catch (recError) {
                    console.error("AI 추천 정보 조회 실패:", recError);
                } finally {
                    setIsRecLoading(false);
                }
            }
        } catch (error) {
            console.error("초기 데이터 로딩 실패:", error);
        }
    }, [job.id, job.jobPostingId, job.postingId, userId, user?.userRole]);

    useEffect(() => {
        fetchInitialData();
    }, [fetchInitialData]);

    // 폴더 토글 핸들러 (API 연동)
    const handleToggleFolder = async (folderId) => {
        // Optimistic UI Update (화면 먼저 갱신)
        const isSelected = selectedFolderIds.includes(folderId);

        // 북마크 카운트 즉시 반영 로직
        if (!isSelected && selectedFolderIds.length === 0) {
            setDetailJob(prev => ({ ...prev, bookmarkCount: (prev.bookmarkCount || 0) + 1 }));
        }
        else if (isSelected && selectedFolderIds.length === 1) {
            setDetailJob(prev => ({ ...prev, bookmarkCount: Math.max(0, (prev.bookmarkCount || 0) - 1) }));
        }

        setSelectedFolderIds(prev =>
            isSelected
                ? prev.filter(id => id !== folderId)
                : [...prev, folderId]
        );

        try {
            const jobId = job.jobPostingId || job.postingId || job.id;
            if (isSelected) {
                await removeBookmark(folderId, jobId);
            } else {
                await addBookmark(folderId, jobId);
            }
        } catch (error) {
            console.error("북마크 변경 실패:", error);
            // 에러 발생 시 롤백
            setSelectedFolderIds(prev =>
                isSelected
                    ? [...prev, folderId]
                    : prev.filter(id => id !== folderId)
            );
            if (!isSelected && selectedFolderIds.length === 0) {
                setDetailJob(prev => ({ ...prev, bookmarkCount: Math.max(0, (prev.bookmarkCount || 0) - 1) }));
            }
            else if (isSelected && selectedFolderIds.length === 1) {
                setDetailJob(prev => ({ ...prev, bookmarkCount: (prev.bookmarkCount || 0) + 1 }));
            }
            toast.error("북마크 상태 변경에 실패했습니다.");
        }
    };

    // 새 폴더 생성 핸들러 (API 연동)
    const handleCreateFolder = async (name) => {
        try {
            await createFolder(name);
            const folderList = await getFoldersWithBookmarkStatus(job.id);

            if (Array.isArray(folderList)) {
                const mappedFolders = folderList.map(f => ({
                    id: f.folderId,
                    name: f.folderName
                }));
                setFolders(mappedFolders);

                const newFolder = folderList.find(f => f.folderName === name);
                if (newFolder) {
                    const jobId = job.jobPostingId || job.postingId || job.id;
                    await addBookmark(newFolder.folderId, jobId);

                    if (selectedFolderIds.length === 0) {
                        setDetailJob(prev => ({ ...prev, bookmarkCount: (prev.bookmarkCount || 0) + 1 }));
                    }
                    setSelectedFolderIds(prev => [...prev, newFolder.folderId]);
                }
            }
        } catch (error) {
            console.error("폴더 생성 실패:", error);
            if (error.response?.status === 409) {
                toast.warning("이미 존재하는 폴더 이름입니다.");
            } else {
                toast.error("폴더 생성 중 오류가 발생했습니다.");
            }
        }
    };

    if (!job) return null;

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'unset';
        };
    }, [onClose]);

    const handleScroll = () => {
        if (modalContentRef.current) {
            const { scrollTop } = modalContentRef.current;
            setShowScrollTop(scrollTop > 300);
        }
    };

    const scrollToTop = () => {
        if (modalContentRef.current) {
            modalContentRef.current.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        }
    };

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6">
            <div
                className="absolute inset-0 bg-black/60 backdrop-blur-[2px] transition-opacity"
                onClick={onClose}
            ></div>

            <div className="relative bg-white rounded-lg w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">

                <button
                    onClick={onClose}
                    className="absolute top-6 right-6 z-20 p-2 rounded-full hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>

                <div
                    ref={modalContentRef}
                    onScroll={handleScroll}
                    className="flex-1 overflow-y-auto light-scrollbar relative"
                >
                    <div className="p-8 md:p-12 pb-12">

                        {/* 1. 헤더 섹션 */}
                        <div className="mb-2">
                            <div className="flex items-center gap-2 mb-2">
                                {detailJob.companyImage ? (
                                    <img src={detailJob.companyImage} alt={detailJob.companyName} className="max-h-6 max-w-[100px] w-auto object-contain" />
                                ) : (
                                    <span className="font-bold text-blue-600">{detailJob.companyName || detailJob.company || job.companyName}</span>
                                )}
                                <span className="text-gray-300">|</span>
                                <span className="font-bold text-gray-800">{detailJob.companyName || detailJob.company || job.companyName}</span>
                            </div>

                            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3 leading-tight">
                                {detailJob.recruitTitle || detailJob.title || job.recruitTitle}
                            </h2>

                            <p className="font-bold text-gray-800 mb-3">
                                {detailJob.jobTitle || detailJob.title || job.jobTitle}
                            </p>

                            <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
                                <span>{formatDateTime(detailJob.startDate)} - {formatDateTime(detailJob.endDate)}</span>
                                <span className="text-red-500 font-bold">({calculateDDay(detailJob.endDate)})</span>

                            </div>

                            <div
                                className="rounded flex flex-col sm:flex-row divide-y sm:divide-y-0 sm:divide-x border-t border-b sm:border-0"
                                style={{ backgroundColor: 'rgba(194, 186, 181, 0.16)' }}
                            >
                                <div className="flex-1 h-[36px] flex items-center justify-center border-r-[0.5px] border-[rgba(127,127,127,0.32)] last:border-0">
                                    <span className="text-[#7F7F7F] text-[13px] leading-[20px] font-normal font-sans">
                                        {[
                                            convertCompanyType(detailJob.companyType),
                                            convertCareerType(detailJob.careerType),
                                            convertEmploymentType(detailJob.employmentType)
                                        ].filter(Boolean).join(' · ')}
                                    </span>
                                </div>
                                <div className="flex-1 h-[36px] flex items-center justify-center border-r-[0.5px] border-[rgba(127,127,127,0.32)] last:border-0">
                                    <span className="text-[#7F7F7F] text-[13px] leading-[20px] font-normal font-sans">
                                        공고 조회 {detailJob.viewCount || 0}회
                                    </span>
                                </div>
                                <div className="flex-1 h-[36px] flex items-center justify-center">
                                    <span className="text-[#7F7F7F] text-[13px] leading-[20px] font-normal font-sans">
                                        북마크 {detailJob.bookmarkCount || 0}회
                                    </span>

                                </div>
                            </div>
                        </div>

                        {/* 2. 액션 버튼 섹션 */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-10">
                            <button
                                onClick={handleSiteClick}
                                className="bg-white border-[0.8px] border-[#C7C7C7] text-[#7A7777] text-[13px] font-normal h-[48px] box-border hover:bg-gray-50 transition-colors flex items-center justify-center leading-[20px]"
                            >
                                채용 사이트
                            </button>
                            <button
                                onClick={handleResumeClick}
                                className="bg-white border-[0.8px] border-[#C7C7C7] text-[#7A7777] text-[13px] font-normal h-[48px] box-border hover:bg-gray-50 transition-colors flex items-center justify-center leading-[20px]"
                            >
                                {detailJob.myCoverLetterId ? '자기소개서 수정하러 가기' : '자기소개서 작성하러 가기'}
                            </button>

                            <div className="relative h-[48px]">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();

                                        if (!userId) {
                                            openConfirm({
                                                message: '로그인이 필요한 서비스입니다.\n로그인 페이지로 이동하시겠습니까?',
                                                onConfirm: () => navigate('/login')
                                            });
                                            return;
                                        }

                                        if (isBookmarked) {
                                            const jobId = job.jobPostingId || job.postingId || job.id;
                                            openConfirm({
                                                message: '북마크를 해제하시겠습니까?\n(모든 폴더에서 제거됩니다)',
                                                confirmText: '해제',
                                                onConfirm: () => {
                                                    Promise.all(selectedFolderIds.map(id => removeBookmark(id, jobId)))
                                                        .then(() => {
                                                            setSelectedFolderIds([]);
                                                            setDetailJob(prev => ({ ...prev, bookmarkCount: Math.max(0, (prev.bookmarkCount || 0) - 1) }));
                                                        })
                                                        .catch(err => console.error("일괄 삭제 실패", err));
                                                }
                                            });
                                        } else {
                                            setIsFolderSelectOpen(!isFolderSelectOpen);
                                        }
                                    }}
                                    className={`w-full h-full bg-white border-[0.8px] border-[#C7C7C7] text-[#7A7777] text-[13px] font-normal box-border hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 leading-[20px] ${isBookmarked ? 'bg-yellow-50 border-yellow-400 text-yellow-700' : ''}`}
                                >
                                    <svg
                                        width="18"
                                        height="18"
                                        viewBox="0 0 24 24"
                                        fill={isBookmarked ? "#FFD700" : "#C4BBB5"}
                                        xmlns="http://www.w3.org/2000/svg"
                                    >
                                        <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                                    </svg>
                                    {isBookmarked ? '북마크 완료' : '공고 북마크'}
                                </button>

                                <BookmarkPopover
                                    isOpen={isFolderSelectOpen}
                                    onClose={() => setIsFolderSelectOpen(false)}
                                    selectedIds={selectedFolderIds}
                                    folders={folders}
                                    onToggleFolder={handleToggleFolder}
                                    onCreateFolder={handleCreateFolder}
                                />
                            </div>
                        </div>

                        {/* 3. 정보 그리드 섹션 */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 mb-12">
                            {/* 열 1: 추천 통계 */}
                            <div className="flex flex-col w-full h-[320px] border border-[#C7C7C7] bg-white">
                                <div className="h-[59px] bg-[#CCD08F] flex items-center justify-center shrink-0">
                                    <span className="font-bold text-[17px] text-black leading-[23px]">
                                        {userId ? `${userName}님을 위한 추천 정보` : 'AI 추천 정보'}
                                    </span>
                                </div>
                                <div className="flex-1 overflow-y-auto light-scrollbar p-6">
                                    <div className="font-sans font-normal text-[17px] leading-[26px] tracking-[0.03em] text-black space-y-4 h-full">
                                        {!userId ? (
                                            <div className="flex flex-col items-center justify-center h-full text-gray-400 text-sm text-center -mt-6">
                                                <p>로그인 후 AI 분석을 통한</p>
                                                <p>맞춤 추천 정보를 받아보세요!</p>
                                            </div>
                                        ) : user?.userRole === 'USER' ? (
                                            <div className="flex flex-col items-center justify-center h-full text-gray-400 text-sm text-center -mt-6">
                                                <p>Git 계정을 연동한 후</p>
                                                <p>이용할 수 있습니다.</p>
                                            </div>
                                        ) : isRecLoading ? (
                                            <div className="flex flex-col items-center justify-center h-full text-gray-500 text-sm text-center -mt-6 space-y-3">
                                                {/* 간단한 스피너 아이콘 */}
                                                <svg className="animate-spin h-8 w-8 text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                </svg>
                                                <p className="animate-pulse font-medium">AI가 추천 사유를 생성중입니다.</p>
                                            </div>
                                        ) : recommendationInfo ? (
                                            recommendationInfo.noReport ? (
                                                <div className="flex flex-col items-center justify-center h-full text-gray-400 text-sm text-center -mt-6">
                                                    <p>리포트 분석을</p>
                                                    <p>먼저 진행해 주세요.</p>
                                                </div>
                                            ) : !recommendationInfo.recommendation ? (
                                                <div className="flex flex-col items-center justify-center h-full text-gray-400 text-sm text-center -mt-6">
                                                    <p>AI 추천 사유가</p>
                                                    <p>아직 생성되지 않았습니다.</p>
                                                </div>
                                            ) : (recommendationInfo.score !== undefined && recommendationInfo.score < 45) ? (
                                                <div className="flex flex-col items-center justify-center h-full text-gray-400 text-sm text-center -mt-6">
                                                    <p>적합도가 낮아</p>
                                                    <p>추천 사유를 생성하지 않습니다.</p>
                                                </div>
                                            ) : (
                                                <p className="whitespace-pre-wrap">{recommendationInfo.recommendation}</p>
                                            )
                                        ) : (
                                            <div className="flex flex-col items-center justify-center h-full text-gray-400 text-sm text-center -mt-6">
                                                <p>AI분석 결과를 바탕으로 분석된</p>
                                                <p>추천 정보가 아직 없습니다.</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* 열 2: 기업 요약 */}
                            <div className="flex flex-col w-full h-[320px] border border-[#C7C7C7] bg-white">
                                <div className="h-[59px] bg-white border-b border-[#C7C7C7] flex items-center justify-center shrink-0">
                                    <span className="font-bold text-[17px] text-black leading-[23px]">
                                        기업정보 요약
                                    </span>
                                </div>
                                <div className="flex-1 overflow-y-auto light-scrollbar p-6">
                                    <div className="font-sans font-normal text-[16px] leading-[26px] tracking-[0.03em] text-gray-700 space-y-4 h-full">
                                        {detailJob.companyAnalysis || detailJob.recentTrend ? (
                                            <>
                                                {detailJob.companyAnalysis && (
                                                    <div className="mb-4">
                                                        <h4 className="font-bold text-black mb-2">🏢 회사 한눈에 보기</h4>
                                                        <p className="whitespace-pre-wrap">{detailJob.companyAnalysis}</p>
                                                    </div>
                                                )}

                                                {detailJob.companyAnalysis && detailJob.recentTrend && <hr className="border-gray-200 my-4" />}

                                                {detailJob.recentTrend && (
                                                    <div>
                                                        <h4 className="font-bold text-black mb-2">📈 최근 사업 동향</h4>
                                                        <p className="whitespace-pre-wrap">{detailJob.recentTrend}</p>
                                                    </div>
                                                )}
                                            </>
                                        ) : (
                                            <div className="flex flex-col items-center justify-center h-full text-gray-400 text-sm text-center -mt-6">
                                                <p>기업 정보 요약이 없습니다.</p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                            </div>

                            {/* 열 3: 채팅 미리보기 모형 */}
                            <div className="flex flex-col w-full h-[320px] border border-[#C7C7C7] bg-white relative">
                                <div className="h-[59px] bg-white border-b border-[#C7C7C7] flex items-center justify-center shrink-0 z-20 relative">
                                    <span className="font-bold text-[17px] text-black leading-[23px]">
                                        채팅방
                                    </span>
                                </div>

                                {/* 그라데이션 오버레이: 절대 수치 제거 및 반응형 패딩 대응 */}
                                {recentMessages.length > 0 && (
                                    <div className="absolute top-[59px] left-0 right-0 h-16 bg-gradient-to-b from-white via-white/80 to-transparent pointer-events-none z-10"></div>
                                )}

                                <div
                                    ref={chatContainerRef} // Ref 연결
                                    className="flex-1 overflow-y-auto light-scrollbar p-4 flex flex-col relative z-0"
                                >
                                    {recentMessages.length > 0 ? (
                                        <div className="flex flex-col space-y-3 pt-4">
                                            {recentMessages.map((msg, idx) => {
                                                const currentUserId = userId;
                                                let isMyMessage = false;
                                                if (userId) {
                                                    if (msg.senderId) {
                                                        isMyMessage = String(msg.senderId) === String(currentUserId);
                                                    } else if (userName && msg.senderNickname) {
                                                        isMyMessage = msg.senderNickname === userName;
                                                    }
                                                }

                                                return (
                                                    <div key={idx} className={`flex flex-col ${isMyMessage ? 'items-end' : 'items-start'}`}>
                                                        {!isMyMessage && (
                                                            <div className="text-gray-500 text-xs mb-1 ml-1">{msg.senderNickname}</div>
                                                        )}
                                                        <div className={`
                                                            p-2.5 rounded-xl text-sm max-w-[80%] break-words
                                                            ${isMyMessage
                                                                ? 'bg-[#6B46C1] text-white rounded-tr-none'
                                                                : 'bg-gray-100 text-gray-800 rounded-tl-none'
                                                            }
                                                        `}>
                                                            {msg.content}
                                                        </div>
                                                        <div className="text-[10px] text-gray-400 mt-1 mx-1">
                                                            {formatMessageTime(msg.createdAt)}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-center justify-center h-full text-gray-400 text-sm text-center">
                                            <p>채팅방에 참여하여</p>
                                            <p>궁금한 점을 물어보세요!</p>
                                        </div>
                                    )}
                                </div>

                                <div className="p-4 pt-2 border-t border-gray-100 bg-white shrink-0 z-20 relative">
                                    <button
                                        onClick={() => {
                                            if (!userId) {
                                                openConfirm({
                                                    message: '로그인이 필요한 서비스입니다.\n로그인 페이지로 이동하시겠습니까?',
                                                    onConfirm: () => navigate('/login')
                                                });
                                            } else if (chatRoom) {
                                                const jobId = job.jobPostingId || job.postingId || job.id;
                                                navigate('/chat', { state: { targetJobId: jobId } });
                                            } else {
                                                handleJoinChat();
                                            }
                                        }}
                                        className="w-full py-2 bg-gray-50 hover:bg-gray-100 rounded text-gray-500 text-sm transition-colors"
                                    >
                                        {!userId ? "로그인하고 참여하기" : "채팅 더 보기"}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* 4. 긴 이미지 섹션 */}
                        <div className="w-full bg-gray-100 flex items-center justify-center">
                            <img
                                src={detailJob.recruitImage || jobDetailImg}
                                alt="Job Detail Description"
                                className="w-full h-auto"
                            />
                        </div>

                    </div>
                </div>

                {showScrollTop && (
                    <button
                        onClick={scrollToTop}
                        className="absolute bottom-8 right-8 p-3 bg-white rounded-full shadow-lg border border-gray-200 hover:bg-gray-50 text-gray-500 transition-all duration-300 z-50 animate-fade-in"
                        aria-label="맨 위로 가기"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
                        </svg>
                    </button>
                )}
            </div>
        </div>
    );
};

export default JobDetailModal;
