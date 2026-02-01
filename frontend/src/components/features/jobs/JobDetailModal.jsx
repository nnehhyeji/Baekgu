
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../../store/useAuthStore';
import jobDetailImg from '../../../assets/job_detail_example.png';
import BookmarkPopover from './BookmarkPopover';
import { createFolder, addBookmark, removeBookmark, getFoldersWithBookmarkStatus } from '../../../api/bookmarkApi';
import { joinChatRoom, getChatRooms, getChatMessages } from '../../../api/chatApi';
import { formatMessageTime } from '../../../utils/dateUtils';
import { convertCompanyType, convertCareerType } from '../../../utils/jobUtils';

const JobDetailModal = ({ job, onClose }) => {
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
    const modalContentRef = useRef(null);
    const navigate = useNavigate();

    // 채팅방 정보 확인 및 로드
    useEffect(() => {
        const fetchChatInfo = async () => {
            if (!user || !job) return;

            try {
                // 1. 내 채팅방 목록 조회
                const res = await getChatRooms();
                const data = res.data || res;
                // chatRoomResponseDtos 대응
                const rooms = data.chatRoomResponseDtos || data.chatRoomRequestDtos || data || [];

                // 현재 공고에 해당하는 채팅방 찾기
                const myRoom = Array.isArray(rooms)
                    ? rooms.find(r => String(r.jobPostingDto?.jobPostingId) === String(job.id))
                    : null;

                setChatRoom(myRoom);

                // 2. 채팅방이 있다면 최근 메시지 조회
                if (myRoom) {
                    const msgRes = await getChatMessages(myRoom.chatRoomId);
                    const msgData = msgRes.data || msgRes;
                    const msgs = msgData.chatMessageResponseDtos || [];
                    // 최근 20개 가져와서 역순 (과거->최신)
                    setRecentMessages(msgs.slice(0, 20).reverse());
                }
            } catch (error) {
                console.error("채팅 정보 로드 실패:", error);
            }
        };

        fetchChatInfo();
    }, [user?.userId, user?.id, job?.id]);

    const handleSiteClick = () => {
        // 백엔드 DTO 확인 결과 필드명: careerSiteUrl
        const url = job.careerSiteUrl;
        if (url && url !== 'null' && url !== 'undefined') {
            window.open(url, '_blank', 'noopener,noreferrer');
        } else {
            alert('채용 사이트 주소가 존재하지 않습니다.');
        }
    };

    const handleResumeClick = () => {
        navigate('/cover-letter/write', { state: { job } });
    };

    // 채팅 참여 핸들러
    const handleJoinChat = async () => {
        if (!user) {
            if (window.confirm('로그인이 필요합니다. 로그인 페이지로 이동하시겠습니까?')) {
                navigate('/login');
            }
            return;
        }

        try {
            await joinChatRoom(job.id);
            navigate('/chat', { state: { targetJobId: job.id } });
        } catch (error) {
            console.error("채팅방 참여 실패:", error);
            // 400 or 409: 이미 참여중일 가능성 -> 채팅 페이지로 이동
            if (error.response?.status === 400 || error.response?.status === 409) {
                navigate('/chat', { state: { targetJobId: job.id } });
            } else {
                alert("채팅방 입장에 실패했습니다.");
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
        const diffTime = end - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays < 0) return '마감됨';
        if (diffDays === 0) return '오늘 마감';
        return `${diffDays}일 남음`;
    };

    // 1. 초기 데이터 로딩 (폴더 목록 및 북마크 여부)
    const fetchInitialData = useCallback(async () => {
        if (!user || !job.id) return;

        try {
            // 해당 공고의 북마크 상태를 포함한 폴더 목록 가져오기
            // DTO List: [{ folderId, folderName, isBookmarked }, ...]
            const folderList = await getFoldersWithBookmarkStatus(job.id);

            if (Array.isArray(folderList)) {
                // UI용 데이터 매핑
                const mappedFolders = folderList.map(f => ({
                    id: f.folderId,
                    name: f.folderName
                }));
                setFolders(mappedFolders);

                // 현재 북마크된 폴더 ID 추출
                const bookmarkedIds = folderList
                    .filter(f => f.isBookmarked)
                    .map(f => f.folderId);
                setSelectedFolderIds(bookmarkedIds);
            } else {
                console.warn("폴더 데이터 형식이 올바르지 않습니다:", folderList);
                setFolders([]);
            }
        } catch (error) {
            console.error("데이터 로딩 실패:", error);
        }
    }, [user, job.id]);

    useEffect(() => {
        fetchInitialData();
    }, [fetchInitialData]);

    // 폴더 토글 핸들러 (API 연동)
    const handleToggleFolder = async (folderId) => {
        // Optimistic UI Update (화면 먼저 갱신)
        const isSelected = selectedFolderIds.includes(folderId);

        setSelectedFolderIds(prev =>
            isSelected
                ? prev.filter(id => id !== folderId)
                : [...prev, folderId]
        );

        try {
            if (isSelected) {
                // 이미 선택됨 -> 해제 요청 (DELETE)
                await removeBookmark(folderId, job.id);
            } else {
                // 선택 안됨 -> 추가 요청 (POST)
                await addBookmark(folderId, job.id);
            }
            // 안전을 위해 최신 상태 다시 로드 (선택 사항)
            // await fetchInitialData(); 
        } catch (error) {
            console.error("북마크 변경 실패:", error);
            // 에러 발생 시 롤백
            setSelectedFolderIds(prev =>
                isSelected
                    ? [...prev, folderId]
                    : prev.filter(id => id !== folderId)
            );
            alert("북마크 상태 변경에 실패했습니다.");
        }
    };

    // 새 폴더 생성 핸들러 (API 연동)
    const handleCreateFolder = async (name) => {
        try {
            // 폴더 생성 요청
            await createFolder(name);

            // 생성된 폴더 ID를 알 수 없으므로 전체 목록을 다시 불러와서 찾는다.
            const folderList = await getFoldersWithBookmarkStatus(job.id);

            // 목록 갱신
            if (Array.isArray(folderList)) {
                const mappedFolders = folderList.map(f => ({
                    id: f.folderId,
                    name: f.folderName
                }));
                setFolders(mappedFolders);

                // 방금 만든 폴더(이름으로 매칭)를 찾아서 자동으로 북마크 추가
                const newFolder = folderList.find(f => f.folderName === name);
                if (newFolder) {
                    await addBookmark(newFolder.folderId, job.id);
                    // UI에 반영
                    setSelectedFolderIds(prev => [...prev, newFolder.folderId]);
                }
            }
        } catch (error) {
            console.error("폴더 생성 실패:", error);
            // 409 Conflict 등의 에러 처리
            if (error.response?.status === 409) {
                alert("이미 존재하는 폴더 이름입니다.");
            } else {
                alert("폴더 생성 중 오류가 발생했습니다.");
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
            {/* 배경 (클릭 시 닫기) */}
            <div
                className="absolute inset-0 bg-black/60 backdrop-blur-[2px] transition-opacity"
                onClick={onClose}
            ></div>

            {/* 모달 콘텐츠 영역 - 스크롤 가능한 컨테이너 */}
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
                    className="flex-1 overflow-y-auto custom-scrollbar relative"
                >
                    {/* 메인 콘텐츠 패딩 래퍼 */}
                    <div className="p-8 md:p-12 pb-12">

                        {/* 1. 헤더 섹션 */}
                        <div className="mb-2">
                            <div className="flex items-center gap-2 mb-2">
                                {job.companyImage ? (
                                    <img src={job.companyImage} alt={job.companyName} className="max-h-6 max-w-[100px] w-auto object-contain" />
                                ) : (
                                    <span className="font-bold text-blue-600">{job.companyName || job.company}</span>
                                )}
                                <span className="text-gray-300">|</span>
                                <span className="font-bold text-gray-800">{job.companyName || job.company}</span>
                            </div>

                            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3 leading-tight">
                                {job.recruitTitle || job.title}
                            </h2>

                            <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
                                <span>{formatDateTime(job.startDate)} - {formatDateTime(job.endDate)}</span>
                                <span className="text-red-500 font-bold">({calculateDDay(job.endDate)})</span>

                            </div>

                            <div
                                className="rounded flex flex-col sm:flex-row divide-y sm:divide-y-0 sm:divide-x border-t border-b sm:border-0"
                                style={{ backgroundColor: 'rgba(194, 186, 181, 0.16)' }}
                            >
                                <div className="flex-1 h-[36px] flex items-center justify-center border-r-[0.5px] border-[rgba(127,127,127,0.32)] last:border-0">
                                    <span className="text-[#7F7F7F] text-[13px] leading-[20px] font-normal font-sans">
                                        {/* 기업 형태 매핑 */}
                                        {convertCompanyType(job.companyType)} ·
                                        {convertCareerType(job.careerType)}
                                    </span>
                                </div>
                                <div className="flex-1 h-[36px] flex items-center justify-center border-r-[0.5px] border-[rgba(127,127,127,0.32)] last:border-0">
                                    <span className="text-[#7F7F7F] text-[13px] leading-[20px] font-normal font-sans">
                                        공고 조회 {job.viewCount || 0}회
                                    </span>
                                </div>
                                <div className="flex-1 h-[36px] flex items-center justify-center">
                                    <span className="text-[#7F7F7F] text-[13px] leading-[20px] font-normal font-sans">
                                        북마크 {job.bookmarkCount || 0}회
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
                                자기소개서 작성하러 가기
                            </button>

                            {/* 북마크 버튼 및 팝오버 */}
                            <div className="relative h-[48px]">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (isBookmarked) {
                                            if (window.confirm('북마크를 해제하시겠습니까? (모든 폴더에서 제거됩니다)')) {
                                                // 모든 선택된 폴더에서 제거
                                                Promise.all(selectedFolderIds.map(id => removeBookmark(id, job.id)))
                                                    .then(() => setSelectedFolderIds([]))
                                                    .catch(err => console.error("일괄 삭제 실패", err));
                                            }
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
                                        {userName}님을 위한 추천 정보
                                    </span>
                                </div>
                                <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                                    <div className="font-sans font-normal text-[17px] leading-[26px] tracking-[0.03em] text-black space-y-4">
                                        <p>[*] RESTful API 설계 및 구현 경험이 있어, 채용 공고에서 요구하는 REST API 기반 서비스 구축에 대한 이해와 관련이 있습니다.</p>
                                        <p>[*] core skills 중 Java가 포함되어 있어, 채용 공고에서 요구하는 Java 개발 역량과 직접적으로 연결됩니다.</p>
                                        <p>[*] 데이터베이스 쿼리 및 트랜잭션 관리에 대한 경험이 있어, ERP 개발 및 운영과 관련된 기술적 요구에 부합할 가능성이 있습니다.</p>
                                        <p>[*] 대규모 트래픽 처리 경험을 우대하므로 실제 프로젝트에서의 성능 최적화 사례를 강조하면 좋습니다.</p>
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
                                <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                                    <div className="font-sans font-normal text-[16px] leading-[26px] tracking-[0.03em] text-gray-700 space-y-4">
                                        {job.companyAnalysis ? (
                                            <p>{job.companyAnalysis}</p>
                                        ) : (
                                            <>
                                                <p>
                                                    다우데이타는 1992년 설립된 코스닥 상장사로, 글로벌 SW 총판 및 다양한 IT 솔루션을 제공합니다.
                                                </p>
                                                <p>
                                                    주요 사업영역: 글로벌 SW 총판(어도비, 오토데스크), 가상화/보안 솔루션, 결제(VAN, PG) 사업 등.
                                                </p>
                                            </>
                                        )}

                                    </div>
                                </div>
                            </div>

                            {/* 열 3: 채팅 미리보기 모형 */}
                            <div className="flex flex-col w-full h-[320px] border border-[#C7C7C7] bg-white">
                                <div className="h-[59px] bg-white border-b border-[#C7C7C7] flex items-center justify-center shrink-0">
                                    <span className="font-bold text-[17px] text-black leading-[23px]">
                                        채팅방
                                    </span>
                                </div>
                                <div className="flex-1 overflow-y-auto custom-scrollbar p-4 flex flex-col">
                                    {chatRoom && recentMessages.length > 0 ? (
                                        <div className="flex flex-col space-y-3">
                                            {recentMessages.map((msg, idx) => {
                                                // 간단한 본인 확인 (user.userId or user.id 사용)
                                                const currentUserId = user?.userId || user?.id;
                                                const isMyMessage = String(msg.senderId) === String(currentUserId);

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
                                        <div className="flex flex-col items-center justify-center h-full text-gray-400 text-sm">
                                            <p>채팅방에 참여하여</p>
                                            <p>궁금한 점을 물어보세요!</p>
                                        </div>
                                    )}
                                </div>

                                <div className="p-4 pt-2 border-t border-gray-100 bg-white shrink-0">
                                    <button
                                        onClick={handleJoinChat}
                                        className="w-full py-2 bg-gray-50 hover:bg-gray-100 rounded text-gray-500 text-sm transition-colors"
                                    >
                                        채팅 더 보기
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* 4. 긴 이미지 섹션 */}
                        <div className="w-full bg-gray-100 flex items-center justify-center">
                            <img
                                src={job.recruitImage || jobDetailImg}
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
