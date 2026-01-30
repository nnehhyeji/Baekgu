import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../../store/useAuthStore';
import jobDetailImg from '../../../assets/job_detail_example.png';
import BookmarkPopover from './BookmarkPopover';
import { getFolders, createFolder, addBookmark, removeBookmark } from '../../../api/bookmarkApi';

const JobDetailModal = ({ job, onClose }) => {
    // 북마크 관련 상태
    const [selectedFolderIds, setSelectedFolderIds] = useState([]); // 선택된 폴더 ID 목록
    const [isFolderSelectOpen, setIsFolderSelectOpen] = useState(false); // 팝오버 열림/닫힘 상태

    // 폴더 목록 상태 (초기값: 가짜 데이터)
    const [folders, setFolders] = useState([]);

    // 파생 상태: 하나라도 선택되어 있으면 북마크 된 것으로 간주
    const isBookmarked = selectedFolderIds.length > 0;

    const [showScrollTop, setShowScrollTop] = useState(false);
    const { user } = useAuthStore();
    const userName = user?.nickname || user?.name || 'Jerry';
    const modalContentRef = useRef(null);
    const navigate = useNavigate();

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

    // 날짜 포맷팅 함수 (예: 2026년 1월 23일 00:00)
    const formatDateTime = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const hour = date.getHours().toString().padStart(2, '0');
        const minute = date.getMinutes().toString().padStart(2, '0');
        return `${year}년 ${month}월 ${day}일 ${hour}:${minute}`;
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


    // 1. 초기 데이터 로딩 (폴더 목록)
    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                // 폴더 목록 가져오기
                const folderData = await getFolders();

                // 데이터 유효성 검사 (배열인지 확인)
                if (Array.isArray(folderData)) {
                    // UI 컴포넌트 호환을 위해 bookmarkFolderId -> id로 매핑 (필요시)
                    const mappedFolders = folderData.map(f => ({
                        id: f.bookmarkFolderId,
                        name: f.name
                    }));
                    setFolders(mappedFolders);
                } else {
                    console.warn("폴더 데이터 형식이 올바르지 않습니다:", folderData);
                    setFolders([]);
                }

                // TODO: 이 공고가 현재 어떤 폴더에 담겨있는지 확인하는 API 호출 필요
                // 현재 API 명세에는 '공고 상세 조회'에서 확인 가능할 것으로 추정됨
                // const jobDetail = await getJobDetail(job.id);
                // if (jobDetail.bookmarkFolderIds) setSelectedFolderIds(jobDetail.bookmarkFolderIds);

            } catch (error) {
                console.error("데이터 로딩 실패:", error);
                // 실패 시 기본값(빈 배열) 유지 또는 에러 처리
            }
        };

        if (user) { // 로그인한 유저만
            fetchInitialData();
        }
    }, [user, job.id]);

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
                await removeBookmark(folderId, job.id); // job.id가 jobPostingId라고 가정
            } else {
                // 선택 안됨 -> 추가 요청 (POST)
                await addBookmark(folderId, job.id);
            }
        } catch (error) {
            console.error("북마크 변경 실패:", error);
            // 에러 발생 시 롤백 로직이 필요할 수 있음
            // alert("북마크 변경을 서버에 반영하지 못했습니다.");
            setSelectedFolderIds(prev =>
                isSelected
                    ? [...prev, folderId] // 원래대로 복구 (다시 추가)
                    : prev.filter(id => id !== folderId) // 원래대로 복구 (다시 제거)
            );
        }
    };

    // 새 폴더 생성 핸들러 (API 연동)
    const handleCreateFolder = async (name) => {
        try {
            const newFolderData = await createFolder(name);
            // 서버 응답이 { bookmarkFolderId: 123, name: '...' } 형태라고 가정
            const newFolder = {
                id: newFolderData.bookmarkFolderId,
                name: newFolderData.name
            };

            setFolders(prev => [...prev, newFolder]);

            // 폴더 생성 후 자동으로 해당 폴더에 공고 북마크 추가
            await addBookmark(newFolder.id, job.id);
            setSelectedFolderIds(prev => [...prev, newFolder.id]);

        } catch (error) {
            console.error("폴더 생성 실패:", error);
            alert("폴더 생성 중 오류가 발생했습니다.");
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
                                        {(() => {
                                            const type = job.companyType;
                                            if (type === 'LARGE_ENTERPRISE') return '대기업';
                                            if (type === 'MID_SIZED_COMPANY') return '중견기업';
                                            if (type === 'PUBLIC_INSTITUTION') return '공공기관';
                                            if (type === 'FOREIGN_COMPANY') return '외국계';
                                            if (type === 'VENTURE_COMPANY') return '벤처기업';
                                            if (type === 'OTHER') return '기타';
                                            return '기업'; // Default
                                        })()} ·
                                        {job.careerType === 'EXPERIENCED' ? ' 경력' : ' 신입'}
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
                                                setSelectedFolderIds([]);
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
                                    <div className="flex flex-col space-y-4">
                                        <div className="self-start">
                                            <div className="text-gray-500 text-xs mb-1 ml-1">불안한 모통시</div>
                                            <div className="bg-gray-100 p-3 rounded-xl rounded-tl-none text-sm text-gray-800 inline-block max-w-[200px]">
                                                데이터엔지니어 직무 관련해서 질문드려도 될까요?
                                            </div>
                                            <div className="text-[10px] text-gray-400 mt-1 ml-1">10:41</div>
                                        </div>
                                        <div className="self-start">
                                            <div className="text-gray-500 text-xs mb-1 ml-1">쉬운 프렌즈폴더</div>
                                            <div className="bg-gray-100 p-3 rounded-xl rounded-tl-none text-sm text-gray-800 inline-block max-w-[200px]">
                                                네, 편하게 물어보세요!
                                            </div>
                                            <div className="text-[10px] text-gray-400 mt-1 ml-1">10:45</div>
                                        </div>
                                        <div className="self-start">
                                            <div className="text-gray-500 text-xs mb-1 ml-1">불안한 모통시</div>
                                            <div className="bg-gray-100 p-3 rounded-xl rounded-tl-none text-sm text-gray-800 inline-block max-w-[200px]">
                                                야근은 잦은 편인가요?
                                            </div>
                                            <div className="text-[10px] text-gray-400 mt-1 ml-1">10:46</div>
                                        </div>
                                    </div>
                                </div>

                                <div className="p-4 pt-2 border-t border-gray-100 bg-white shrink-0">
                                    <button className="w-full py-2 bg-gray-50 hover:bg-gray-100 rounded text-gray-500 text-sm transition-colors">
                                        채팅 더 보기
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* 4. 긴 이미지 섹션 - 패딩 래퍼 내부로 이동됨 */}
                        <div className="w-full bg-gray-100 flex items-center justify-center">
                            <img
                                src={job.recruitImage || jobDetailImg}

                                alt="Job Detail Description"
                                className="w-full h-auto"
                            />
                        </div>

                    </div>{/* 패딩 래퍼 종료 */}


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
