import React, { useState, useEffect } from 'react';
import { Bookmark, FolderPlus, MoreVertical, ArrowLeft, Trash2, Edit2 } from 'lucide-react';
// 1. API 함수들을 가져옵니다.
import { getFolders, createFolder, updateFolder, deleteFolder } from '@/api/bookmarkApi';

// ... BookmarkFolder, FolderDetail 컴포넌트는 그대로 두시면 됩니다 ...

const BookmarkList = () => {
    const [folders, setFolders] = useState([]);
    const [currentFolder, setCurrentFolder] = useState(null);

    // 2. [데이터 새로고침] 서버에서 최신 목록을 가져와 상태를 업데이트하는 함수
    const refreshFolders = async () => {
        try {
            const data = await getFolders();
            // 서버 필드명(bookmarkFolderId)을 컴포넌트 내부의 id로 맞춰서 저장합니다.
            const mappedData = data.map(folder => ({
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

    // 4. [폴더 생성] 피드백 반영: 여기서 try...catch로 에러를 잡습니다.
    const handleCreateFolder = async () => {
        const name = prompt("새 폴더 이름을 입력하세요");
        if (!name) return;

        try {
            await createFolder(name); // API 호출
            alert("폴더 생성 성공!");
            refreshFolders(); // 성공하면 목록 새로고침
        } catch (error) {
            console.error("폴더 생성 실패:", error);
            alert("폴더 생성 실패!");
        }
    };

    // 5. [폴더 삭제]
    const handleDeleteFolder = async (id) => {
        if (!window.confirm("정말 이 폴더를 삭제하시겠습니까?")) return;

        try {
            await deleteFolder(id); // API 호출
            alert("삭제되었습니다.");
            refreshFolders(); // 성공하면 목록 새로고침
        } catch (error) {
            console.error("폴더 삭제 실패:", error);
            alert("폴더 삭제 실패!");
        }
    };

    // 6. [폴더 수정]
    const handleEditFolder = async (folder) => {
        const newName = prompt("폴더 이름을 수정하세요", folder.name);
        if (!newName || newName === folder.name) return;

        try {
            await updateFolder(folder.id, newName); // API 호출
            alert("수정되었습니다.");
            refreshFolders(); // 성공하면 목록 새로고침
        } catch (error) {
            console.error("폴더 수정 실패:", error);
            alert("폴더 수정 실패!");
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

export default BookmarkList;