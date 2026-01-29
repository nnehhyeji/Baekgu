import React, { useState } from 'react';
import { Bookmark, FolderPlus, MoreVertical, ArrowLeft, Trash2, Edit2, FileText } from 'lucide-react';

// 개별 폴더 컴포넌트
const BookmarkFolder = ({ folder, onClick, onEdit, onDelete }) => {
    const [showOptions, setShowOptions] = useState(false);

    return (
        <div
            className="relative group h-32 bg-gray-200 hover:bg-[#D9E3CC] transition-colors duration-200 cursor-pointer flex flex-col justify-between p-4"
            onClick={onClick}
        >
            <div className="flex justify-between items-start">
                <span className="font-bold text-sm tracking-tight text-gray-800 group-hover:text-black">
                    {folder.name}
                </span>

                {/* 옵션 메뉴 (수정/삭제) - 호버 시 또는 메뉴 열림 시 노출 */}
                <div className="relative" onClick={(e) => e.stopPropagation()}>
                    <button
                        onClick={() => setShowOptions(!showOptions)}
                        className={`p-1 rounded-full hover:bg-black/10 transition-colors ${showOptions ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                    >
                        <MoreVertical size={16} className="text-gray-600" />
                    </button>

                    {showOptions && (
                        <div className="absolute right-0 top-6 w-24 bg-white shadow-lg border border-gray-100 py-1 z-20">
                            <button
                                onClick={() => { setShowOptions(false); onEdit(folder); }}
                                className="w-full text-left px-3 py-2 text-xs text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                            >
                                <Edit2 size={12} /> 이름 변경
                            </button>
                            <button
                                onClick={() => { setShowOptions(false); onDelete(folder.id); }}
                                className="w-full text-left px-3 py-2 text-xs text-red-600 hover:bg-red-50 flex items-center gap-2"
                            >
                                <Trash2 size={12} /> 삭제
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <div className="text-xs text-gray-500 group-hover:text-gray-700">
                {folder.itemCount}개 항목
            </div>

            {/* 배경 오버레이 클릭 시 옵션 닫기 */}
            {showOptions && (
                <div className="fixed inset-0 z-10" onClick={(e) => { e.stopPropagation(); setShowOptions(false); }} />
            )}
        </div>
    );
};

// 폴더 상세 뷰 (북마크 목록)
const FolderDetail = ({ folder, onBack }) => {
    // 더미 데이터: 폴더 내부의 공고들
    const posts = [
        { id: 1, title: '2026 상반기 신입 공채', company: '삼성전자', dday: 'D-12' },
        { id: 2, title: 'Front-end 개발자 채용', company: '네이버', dday: 'D-5' },
        { id: 3, title: 'IT 서비스 기획 채용전제형 인턴', company: '카카오', dday: 'D-20' },
    ];

    return (
        <div className="w-full min-h-[300px] bg-gray-50 p-6 animate-fade-in">
            <button
                onClick={onBack}
                className="flex items-center gap-2 text-gray-600 hover:text-black mb-6 text-sm font-medium"
            >
                <ArrowLeft size={16} />
                폴더 목록으로 돌아가기
            </button>

            <h2 className="text-2xl font-bold text-gray-900 mb-2">{folder.name}</h2>
            <p className="text-xs text-gray-500 mb-8 border-b border-gray-200 pb-4">총 {posts.length}개의 북마크된 공고가 있습니다.</p>

            <div className="grid grid-cols-1 gap-3">
                {posts.map(post => (
                    <div key={post.id} className="bg-white border border-gray-200 p-4 flex items-center justify-between hover:shadow-sm transition-shadow">
                        <div className="flex flex-col gap-1">
                            <span className="text-xs text-blue-600 font-bold">{post.company}</span>
                            <span className="text-sm font-medium text-gray-800">{post.title}</span>
                        </div>
                        <span className="text-xs font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded">{post.dday}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

// 메인 컴포넌트
const BookmarkList = () => {
    // 초기 폴더 데이터
    const [folders, setFolders] = useState([
        { id: 1, name: '인턴', itemCount: 3 },
        { id: 2, name: '중요도 상', itemCount: 12 },
        { id: 3, name: '중요도 하', itemCount: 5 },
    ]);

    // 현재 보고 있는 폴더 (null이면 목록 뷰)
    const [currentFolder, setCurrentFolder] = useState(null);

    // 폴더 생성
    const handleCreateFolder = () => {
        const name = prompt("새 폴더 이름을 입력하세요");
        if (name) {
            const newFolder = {
                id: Date.now(),
                name,
                itemCount: 0
            };
            setFolders([...folders, newFolder]);
        }
    };

    // 폴더 삭제
    const handleDeleteFolder = (id) => {
        if (window.confirm("정말 이 폴더를 삭제하시겠습니까? 안의 내용도 함께 삭제됩니다.")) {
            setFolders(folders.filter(f => f.id !== id));
        }
    };

    // 폴더 수정
    const handleEditFolder = (folder) => {
        const newName = prompt("폴더 이름을 수정하세요", folder.name);
        if (newName) {
            setFolders(folders.map(f => f.id === folder.id ? { ...f, name: newName } : f));
        }
    };

    // 뷰 분기
    if (currentFolder) {
        return <FolderDetail folder={currentFolder} onBack={() => setCurrentFolder(null)} />;
    }

    return (
        <div className="w-full mb-10">
            {/* Header */}
            <div className="flex items-center justify-between mb-4 bg-gray-50 p-3 rounded-md">
                <div className="flex items-center gap-2">
                    <Bookmark className="text-gray-600" size={20} />
                    <h3 className="text-lg font-bold text-gray-800">북마크한 채용공고</h3>
                </div>
            </div>

            {/* Grid */}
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

                {/* 새 폴더 추가 버튼 */}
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

export default BookmarkList;
