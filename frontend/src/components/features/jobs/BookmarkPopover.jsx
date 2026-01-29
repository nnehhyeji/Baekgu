import React, { useState, useRef, useEffect } from 'react';

const BookmarkPopover = ({ isOpen, onClose, selectedIds, onToggleFolder, onCreateFolder, folders = [] }) => {
    const [newFolderName, setNewFolderName] = useState('');
    const popoverRef = useRef(null);

    // 외부 클릭 감지하여 닫기
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (popoverRef.current && !popoverRef.current.contains(event.target)) {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen, onClose]);

    const submitNewFolder = (e) => {
        e.preventDefault();
        if (newFolderName.trim()) {
            onCreateFolder(newFolderName);
            setNewFolderName('');
        }
    };

    if (!isOpen) return null;

    return (
        <div
            ref={popoverRef}
            className="absolute top-full right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-gray-200 z-50 animate-fade-in-up"
        >
            {/* 헤더 */}
            <div className="p-3 border-b border-gray-100 flex justify-between items-center">
                <span className="text-sm font-bold text-gray-800">폴더 선택</span>
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>

            {/* 폴더 리스트 */}
            <div className="p-2 max-h-48 overflow-y-auto custom-scrollbar">
                {folders.map((folder) => {
                    const isSelected = selectedIds.includes(folder.id);
                    return (
                        <div
                            key={folder.id}
                            onClick={() => onToggleFolder(folder.id)}
                            className={`flex items-center gap-3 p-2 rounded cursor-pointer transition-colors ${isSelected ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
                        >
                            <div className={`w-5 h-5 rounded border flex items-center justify-center ${isSelected ? 'bg-blue-500 border-blue-500' : 'border-gray-300 bg-white'}`}>
                                {isSelected && (
                                    <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                                    </svg>
                                )}
                            </div>
                            <span className={`text-sm ${isSelected ? 'text-blue-700 font-medium' : 'text-gray-600'}`}>
                                {folder.name}
                            </span>
                        </div>
                    );
                })}
            </div>

            {/* 새 폴더 생성 */}
            <div className="p-3 border-t border-gray-100 bg-gray-50 rounded-b-lg">
                <form onSubmit={submitNewFolder} className="flex gap-2">
                    <input
                        type="text"
                        value={newFolderName}
                        onChange={(e) => setNewFolderName(e.target.value)}
                        placeholder="새 폴더 이름"
                        className="flex-1 text-xs px-2 py-1.5 border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                    />
                    <button
                        type="submit"
                        className="bg-blue-600 text-white text-xs px-3 py-1.5 rounded hover:bg-blue-700 transition-colors shrink-0"
                    >
                        추가
                    </button>
                </form>
            </div>
        </div>
    );
};

export default BookmarkPopover;
