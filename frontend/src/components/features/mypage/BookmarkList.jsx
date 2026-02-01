
import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import { Bookmark, FolderPlus, MoreVertical, ArrowLeft, Trash2, Edit2, Calendar, Building2 } from 'lucide-react';
// 1. API 함수들을 가져옵니다.
import { getFolders, createFolder, updateFolder, deleteFolder, getJobPostingsInFolder } from '@/api/bookmarkApi';

const BookmarkList = () => {
    const [folders, setFolders] = useState([]);
    const [currentFolder, setCurrentFolder] = useState(null);

    // 2. [데이터 새로고침] 서버에서 최신 목록을 가져와 상태를 업데이트하는 함수
    const refreshFolders = async () => {
        try {
            const data = await getFolders();
            // bookmarkApi.js에서 이미 data.data.bookmarkFolders를 반환함 (수정된 로직 반영)
            const list = data || [];

            // 서버 필드명(bookmarkFolderId)을 컴포넌트 내부의 id로 맞춰서 저장합니다.
            const mappedData = list.map(folder => ({
                id: folder.bookmarkFolderId,
                name: folder.folderName,
                itemCount: folder.bookmarkCount || 0
            }));
            setFolders(mappedData);
        } catch (error) {
            console.error("목록 로딩 실패:", error);
        }
    };

    // 3. [초기 로드] 컴포넌트가 처음 뜰 때 목록을 가져옵니다.
    useEffect(() => {
        refreshFolders();
    }, []);

    // 4. [폴더 생성]
    const handleCreateFolder = async () => {
        const name = prompt("새 폴더 이름을 입력하세요");
        if (!name) return;

        try {
            await createFolder(name); // API 호출
            toast.success("폴더 생성 성공!");
            refreshFolders(); // 성공하면 목록 새로고침
        } catch (error) {
            console.error("폴더 생성 실패:", error);
            if (error.response?.status === 409) {
                toast.error("이미 존재하는 폴더 이름입니다.");
            } else {
                toast.error("폴더 생성 실패!");
            }
        }
    };

    // 5. [폴더 삭제]
    const handleDeleteFolder = async (id) => {
        if (!window.confirm("정말 이 폴더를 삭제하시겠습니까? (내부 북마크도 삭제될 수 있습니다)")) return;

        try {
            await deleteFolder(id); // API 호출
            toast.success("삭제되었습니다.");
            refreshFolders(); // 성공하면 목록 새로고침
        } catch (error) {
            console.error("폴더 삭제 실패:", error);
            toast.error("폴더 삭제 실패!");
        }
    };

    // 6. [폴더 수정]
    const handleEditFolder = async (folder) => {
        const newName = prompt("폴더 이름을 수정하세요", folder.name);
        if (!newName || newName === folder.name) return;

        try {
            await updateFolder(folder.id, newName); // API 호출
            toast.success("수정되었습니다.");
            refreshFolders(); // 성공하면 목록 새로고침
        } catch (error) {
            console.error("폴더 수정 실패:", error);
            toast.error("폴더 수정 실패!");
        }
    };

    if (currentFolder) {
        return <FolderDetail folder={currentFolder} onBack={() => setCurrentFolder(null)} />;
    }

    return (
        <div className="w-full mb-10">
            <div className="flex items-center justify-between mb-4 bg-gray-50 p-3 rounded-md">
                <div className="flex items-center gap-2">
                    <Bookmark className="text-gray-600" size={20} />
                    <h3 className="text-lg font-bold text-gray-800">북마크한 채용공고</h3>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {folders.map(folder => (
                    <BookmarkFolder
                        key={folder.id}
                        folder={folder}
                        onClick={() => setCurrentFolder(folder)}
                        onDelete={handleDeleteFolder}
                        onEdit={handleEditFolder}
                    />
                ))}

                <button
                    onClick={handleCreateFolder}
                    className="h-32 bg-gray-100 hover:bg-gray-200 border border-dashed border-gray-300 transition-colors flex flex-col items-center justify-center gap-2 text-gray-400 hover:text-gray-600 rounded-none cursor-pointer"
                >
                    <FolderPlus size={24} />
                    <span className="text-xs font-medium">새 폴더 추가</span>
                </button>
            </div>
        </div>
    );
};

// 📂 북마크 폴더 아이템 컴포넌트
const BookmarkFolder = ({ folder, onClick, onDelete, onEdit }) => {
    return (
        <div
            className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow cursor-pointer relative group flex flex-col justify-between h-32"
            onClick={onClick}
        >
            <div className="flex justify-between items-start">
                <div className="p-2 bg-blue-50 rounded-lg">
                    <Bookmark className="text-blue-500" size={24} />
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                        onClick={(e) => { e.stopPropagation(); onEdit(folder); }}
                        className="p-1 hover:bg-gray-100 rounded text-gray-500 hover:text-blue-500"
                    >
                        <Edit2 size={16} />
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); onDelete(folder.id); }}
                        className="p-1 hover:bg-gray-100 rounded text-gray-500 hover:text-red-500"
                    >
                        <Trash2 size={16} />
                    </button>
                </div>
            </div>
            <div>
                <h4 className="font-bold text-gray-800 truncate">{folder.name}</h4>
                <p className="text-xs text-gray-500">{folder.itemCount}개 공고</p>
            </div>
        </div>
    );
};

// 📂 폴더 상세 보기 컴포넌트 (내부 목록용)
const FolderDetail = ({ folder, onBack }) => {
    const navigate = useNavigate();
    const [bookmarks, setBookmarks] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    // 공고 목록 가져오기
    useEffect(() => {
        const fetchBookmarks = async () => {
            setIsLoading(true);
            try {
                const data = await getJobPostingsInFolder(folder.id);
                // DTO: BookmarkListPageResponseDto { bookmarks: [...] }
                setBookmarks(data.bookmarks || []);
            } catch (error) {
                console.error("공고 목록 로딩 실패:", error);
                toast.error("공고 목록을 불러오지 못했습니다.");
            } finally {
                setIsLoading(false);
            }
        };

        fetchBookmarks();
    }, [folder.id]);

    const handleJobClick = (bookmarkId) => {
        // 백엔드 명세상 bookmarkId를 주므로 이를 사용. 
        // 쿼리 파라미터 방식으로 이동해야 JobPostings 페이지에서 모달을 띄울 수 있음
        navigate(`/job-postings?jobId=${bookmarkId}`);
    };

    const formatDate = (dateString) => {
        if (!dateString) return '';
        const d = new Date(dateString);
        return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    };

    return (
        <div className="w-full">
            {/* 헤더 */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                        <ArrowLeft size={24} className="text-gray-600" />
                    </button>
                    <h2 className="text-2xl font-bold text-gray-800">{folder.name}</h2>
                    <span className="text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                        {bookmarks.length}
                    </span>
                </div>
            </div>

            {/* 목록 */}
            <div className="bg-white rounded-lg border border-gray-200 min-h-[300px]">
                {isLoading ? (
                    <div className="flex items-center justify-center h-[300px] text-gray-400">
                        로딩 중...
                    </div>
                ) : bookmarks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-[300px] text-gray-400 gap-4">
                        <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center">
                            <Bookmark size={32} className="text-gray-300" />
                        </div>
                        <p>보관된 채용 공고가 없습니다.</p>
                        <button
                            onClick={() => navigate('/job-postings')}
                            className="text-blue-500 text-sm hover:underline"
                        >
                            채용공고 보러 가기
                        </button>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {bookmarks.map((item) => (
                            <div
                                key={item.bookmarkId}
                                onClick={() => handleJobClick(item.bookmarkId)}
                                className="p-5 hover:bg-gray-50 cursor-pointer transition-colors flex flex-col sm:flex-row sm:items-center gap-4 group"
                            >
                                {/* 썸네일 */}
                                <div className="w-16 h-16 rounded border border-gray-200 flex items-center justify-center bg-white shrink-0 overflow-hidden">
                                    {item.companyImage ? (
                                        <img src={item.companyImage} alt={item.companyName} className="w-full h-full object-contain p-1" />
                                    ) : (
                                        <Building2 className="text-gray-300" size={24} />
                                    )}
                                </div>

                                {/* 정보 */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-sm font-bold text-gray-600">{item.companyName}</span>
                                        {/* 고용 형태 등 뱃지 추가 가능 */}
                                        {item.employmentType && (
                                            <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">
                                                {item.employmentType}
                                            </span>
                                        )}
                                    </div>
                                    <h3 className="font-bold text-lg text-gray-800 truncate group-hover:text-blue-600 transition-colors">
                                        {item.recruitTitle || item.jobTitle}
                                    </h3>
                                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                                        <div className="flex items-center gap-1">
                                            <Calendar size={12} />
                                            <span>
                                                {formatDate(item.employmentStartDate)} ~ {formatDate(item.employmentEndDate)}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* 화살표 (Hover 시 보임) */}
                                <div className="hidden sm:block text-gray-300 group-hover:text-gray-400 group-hover:translate-x-1 transition-all">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                                    </svg>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default BookmarkList;