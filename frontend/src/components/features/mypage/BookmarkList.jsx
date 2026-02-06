import React, { useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import { Bookmark, FolderPlus, Edit2, Trash2, Check, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { getFolders, createFolder, updateFolder, deleteFolder } from '@/api/bookmarkApi';

const BookmarkList = () => {
    const [folders, setFolders] = useState([]);
    const [editingId, setEditingId] = useState(null); // ID of folder being edited
    const [editName, setEditName] = useState("");
    const [isCreating, setIsCreating] = useState(false); // Mode for creating new folder
    const [createName, setCreateName] = useState("");

    // Pagination State
    const [currentPage, setCurrentPage] = useState(0);
    const ITEMS_PER_PAGE = 5;

    const navigate = useNavigate();
    const createInputRef = useRef(null);
    const editInputRef = useRef(null);

    // 2. [데이터 새로고침] 서버에서 최신 목록을 가져와 상태를 업데이트하는 함수
    const refreshFolders = async () => {
        try {
            const data = await getFolders();
            const list = data || [];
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

    // 3. [초기 로드]
    useEffect(() => {
        refreshFolders();
    }, []);

    // Focus input when creating
    useEffect(() => {
        if (isCreating && createInputRef.current) {
            createInputRef.current.focus();
        }
    }, [isCreating]);

    // Focus input when editing
    useEffect(() => {
        if (editingId && editInputRef.current) {
            editInputRef.current.focus();
        }
    }, [editingId]);

    // Ensure page is valid if items decrease
    useEffect(() => {
        const totalItems = folders.length + 1; // +1 for the Add Button
        const maxPage = Math.ceil(totalItems / ITEMS_PER_PAGE) - 1;
        if (currentPage > maxPage && maxPage >= 0) {
            setCurrentPage(maxPage);
        } else if (maxPage < 0) { // No items at all, reset to page 0
            setCurrentPage(0);
        }
    }, [folders, currentPage]);


    // 4. [폴더 생성 완료]
    const submitCreateFolder = async () => {
        if (!createName.trim()) {
            setIsCreating(false);
            setCreateName("");
            return;
        }

        try {
            await createFolder(createName);
            toast.success("폴더 생성 성공!");
            setIsCreating(false);
            setCreateName("");
            refreshFolders();
        } catch (error) {
            console.error("폴더 생성 실패:", error);
            if (error.response?.status === 409) {
                toast.error("이미 존재하는 폴더 이름입니다.");
            } else {
                toast.error("폴더 생성 실패!");
            }
        }
    };

    const cancelCreate = () => {
        setIsCreating(false);
        setCreateName("");
    };

    // 5. [폴더 삭제]
    const handleDeleteFolder = async (id) => {
        if (!window.confirm("정말 이 폴더를 삭제하시겠습니까? (내부 북마크도 삭제될 수 있습니다)")) return;

        try {
            await deleteFolder(id);
            toast.success("삭제되었습니다.");
            refreshFolders();
        } catch (error) {
            console.error("폴더 삭제 실패:", error);
            toast.error("폴더 삭제 실패!");
        }
    };

    // 6. [폴더 수정 시작]
    const startEdit = (folder) => {
        setEditingId(folder.id);
        setEditName(folder.name);
    };

    // 7. [폴더 수정 완료]
    const submitEditFolder = async () => {
        if (!editName.trim()) {
            setEditingId(null);
            return;
        }

        // 이름이 같으면 API 호출 스킵
        const currentFolder = folders.find(f => f.id === editingId);
        if (currentFolder && currentFolder.name === editName) {
            setEditingId(null);
            return;
        }

        try {
            await updateFolder(editingId, editName);
            toast.success("수정되었습니다.");
            setEditingId(null);
            refreshFolders();
        } catch (error) {
            console.error("폴더 수정 실패:", error);
            toast.error("폴더 수정 실패!");
        }
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditName("");
    };

    // --- Pagination Logic ---
    const totalPages = Math.max(1, Math.ceil(folders.length / ITEMS_PER_PAGE));

    // Slice folders for the current page
    const currentFolders = folders.slice(currentPage * ITEMS_PER_PAGE, (currentPage + 1) * ITEMS_PER_PAGE);

    // Always prepend the "Add Button" to the start of the list
    const currentItems = [{ type: 'ADD_BUTTON' }, ...currentFolders];

    const handlePrevPage = () => {
        if (currentPage > 0) setCurrentPage(prev => prev - 1);
    };

    const handleNextPage = () => {
        if (currentPage < totalPages - 1) setCurrentPage(prev => prev + 1);
    };

    return (
        <div className="w-full mb-10">
            <div className="flex items-center justify-between mb-4 p-3 px-1">
                <div className="flex items-center gap-2">
                    <Bookmark className="text-gray-400" size={20} />
                    <h3 className="text-lg font-bold text-gray-200">
                        북마크한 채용공고 <span className="text-gray-500 ml-1 text-sm font-normal">{folders.length}개의 폴더</span>
                    </h3>
                </div>

                {/* Pagination Controls */}
                <div className="flex items-center gap-2">
                    <button
                        onClick={handlePrevPage}
                        disabled={currentPage === 0}
                        className={`p-1 rounded-full transition-colors ${currentPage === 0 ? 'text-zinc-700 cursor-not-allowed' : 'text-gray-400 hover:bg-zinc-800 hover:text-white'}`}
                    >
                        <ChevronLeft size={20} />
                    </button>
                    <button
                        onClick={handleNextPage}
                        disabled={currentPage >= totalPages - 1}
                        className={`p-1 rounded-full transition-colors ${currentPage >= totalPages - 1 ? 'text-zinc-700 cursor-not-allowed' : 'text-gray-400 hover:bg-zinc-800 hover:text-white'}`}
                    >
                        <ChevronRight size={20} />
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 min-h-[140px]">
                {/* Added min-h to prevent layout shift if fewer items */}
                {currentItems.map((item, index) => {
                    if (item.type === 'ADD_BUTTON') {
                        // Render Add Button / Create Form
                        return isCreating ? (
                            <div key="create-card" className="bg-[#27272A] p-6 rounded-sm shadow-sm border border-zinc-700 h-28 flex flex-col justify-center gap-2 relative">
                                <input
                                    ref={createInputRef}
                                    type="text"
                                    className="w-full bg-zinc-800 text-white px-2 py-1 rounded border border-zinc-600 focus:outline-none focus:border-[#CCD08F] text-sm"
                                    value={createName}
                                    onChange={(e) => setCreateName(e.target.value)}
                                    onBlur={cancelCreate}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') submitCreateFolder();
                                        if (e.key === 'Escape') cancelCreate();
                                    }}
                                    placeholder="폴더 이름 입력"
                                />
                                <div className="flex justify-end gap-2 mt-1">
                                    <button onClick={submitCreateFolder} className="p-1 bg-[#CCD08F] rounded-full text-black hover:opacity-80">
                                        <Check size={14} />
                                    </button>
                                    <button onClick={cancelCreate} className="p-1 bg-zinc-700 rounded-full text-gray-300 hover:bg-zinc-600">
                                        <X size={14} />
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <button
                                key="add-button"
                                onClick={() => setIsCreating(true)}
                                className="h-28 bg-[#27272A] hover:border-zinc-500 border border-dashed border-zinc-600 transition-colors flex flex-col items-center justify-center gap-1 text-gray-500 hover:text-gray-300 rounded-sm cursor-pointer"
                            >
                                <FolderPlus size={20} />
                                <span className="text-xs font-medium">새 폴더 추가</span>
                            </button>
                        );
                    } else {
                        // Render Folder
                        return (
                            <BookmarkFolderItem
                                key={item.id}
                                folder={item}
                                isEditing={editingId === item.id}
                                editName={editName}
                                setEditName={setEditName}
                                onSubmitEdit={submitEditFolder}
                                onCancelEdit={cancelEdit}
                                onNavigate={(folder) => navigate(`/bookmarks/${folder.id}`, { state: { folderName: folder.name } })}
                                onStartEdit={startEdit}
                                onDelete={handleDeleteFolder}
                                inputRef={editInputRef}
                            />
                        );
                    }
                })}
            </div>
        </div>
    );
};

const BookmarkFolderItem = ({
    folder, isEditing, editName, setEditName, onSubmitEdit, onCancelEdit, onNavigate, onStartEdit, onDelete, inputRef
}) => {
    if (isEditing) {
        return (
            <div className="bg-[#27272A] p-6 rounded-sm shadow-sm border border-zinc-700 h-28 flex flex-col justify-center gap-2 relative">
                <input
                    ref={inputRef}
                    type="text"
                    className="w-full bg-zinc-800 text-white px-2 py-1 rounded border border-zinc-600 focus:outline-none focus:border-[#CCD08F] text-sm"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onBlur={onCancelEdit}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') onSubmitEdit();
                        if (e.key === 'Escape') onCancelEdit();
                    }}
                />
                <div className="text-[10px] text-gray-500 mt-1 pl-1">엔터키를 눌러 저장</div>
                <button
                    onClick={onSubmitEdit}
                    className="absolute right-4 bottom-4 p-1 bg-[#CCD08F] rounded-full text-black hover:opacity-90 shadow-md"
                >
                    <Check size={14} />
                </button>
            </div>
        )
    }

    return (
        <div
            className="
                bg-[#27272A] p-6 rounded-sm shadow-sm border border-zinc-700 
                transition-all cursor-pointer relative group flex flex-col justify-between h-28
                hover:border-zinc-500
            "
            onClick={() => onNavigate(folder)}
        >
            <div className="flex justify-between items-start">
                <h3 className="text-gray-400 text-sm font-medium leading-tight truncate mr-2">{folder.name}</h3>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <button
                        onClick={(e) => { e.stopPropagation(); onStartEdit(folder); }}
                        className="p-1 hover:bg-white/10 rounded text-gray-500 transition-colors"
                        title="이름 수정"
                    >
                        <Edit2 size={12} />
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); onDelete(folder.id); }}
                        className="p-1 hover:bg-red-500/10 rounded text-gray-500 hover:text-red-400 transition-colors"
                        title="삭제"
                    >
                        <Trash2 size={12} />
                    </button>
                </div>
            </div>
            <div className="flex items-baseline gap-1 mt-2">
                <span className="text-3xl font-bold text-gray-200">{folder.itemCount}</span>
                <span className="text-sm text-gray-500">개 공고</span>
            </div>
        </div>
    );
};

export default BookmarkList;