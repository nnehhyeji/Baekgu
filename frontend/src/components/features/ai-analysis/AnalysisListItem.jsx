import React from 'react';
import Button from '../../common/Button';

const AnalysisListItem = ({ id, title, date, onCheck, onEdit, onDelete }) => {
    const [isEditing, setIsEditing] = React.useState(false);
    const [editTitle, setEditTitle] = React.useState(title);

    const handleSave = () => {
        onEdit(id, editTitle);
        setIsEditing(false);
    };

    const handleCancel = () => {
        setEditTitle(title);
        setIsEditing(false);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') handleSave();
        if (e.key === 'Escape') handleCancel();
    };

    const [isMenuOpen, setIsMenuOpen] = React.useState(false);

    // 메뉴가 열려있을 때 외부 클릭 감지하여 닫기
    React.useEffect(() => {
        const handleClickOutside = (event) => {
            if (isMenuOpen && !event.target.closest('.analysis-menu-container')) {
                setIsMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isMenuOpen]);

    return (
        <div className="w-full bg-white border border-[#EBEBEB] p-0 h-auto md:h-[69px] flex flex-col md:flex-row justify-between items-start md:items-center px-6 md:px-8 gap-4 shadow-sm hover:shadow-md transition-shadow group relative">
            <div className="flex flex-col gap-1 flex-1 min-w-0 mr-4">
                {isEditing ? (
                    <div className="flex items-center w-full">
                        <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.target.blur(); // 포커스 해제 -> onBlur 트리거 -> 저장
                                }
                                if (e.key === 'Escape') {
                                    setEditTitle(title); // 취소: 원래 값 복원
                                    setIsEditing(false); // 수정 모드 종료
                                }
                            }}
                            onBlur={handleSave} // 외부 클릭 시 자동 저장
                            autoFocus
                            className="font-bold text-base text-gray-900 border-b border-black outline-none bg-transparent flex-1 max-w-[500px]"
                        />
                    </div>
                ) : (
                    <h3 className="text-base font-bold text-gray-900 truncate">{title}</h3>
                )}
            </div>
            <div className="flex items-center justify-between w-full md:w-auto gap-4 md:gap-6 shrink-0 z-10">
                <span className="text-xs text-gray-400 whitespace-nowrap">생성일 : {date}</span>

                <div className="flex items-center gap-4">
                    <Button
                        variant="primary"
                        className="!w-auto !py-1.5 !px-5 !text-xs !font-medium whitespace-nowrap !rounded-full"
                        onClick={onCheck}
                    >
                        분석 확인
                    </Button>

                    {/* Context Menu (Three Dots) */}
                    <div className="relative analysis-menu-container">
                        <button
                            className="p-1 rounded-full hover:bg-gray-100 text-gray-400"
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsMenuOpen(!isMenuOpen);
                            }}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                            </svg>
                        </button>

                        {isMenuOpen && (
                            <div className="absolute left-full top-0 ml-2 w-32 bg-white rounded-lg shadow-lg border border-gray-100 py-1 z-50 flex flex-col">
                                <button
                                    className="px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 w-full"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setIsEditing(true);
                                        setIsMenuOpen(false);
                                    }}
                                >
                                    이름 수정
                                </button>
                                <button
                                    className="px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 w-full"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onDelete(id);
                                        setIsMenuOpen(false);
                                    }}
                                >
                                    삭제
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AnalysisListItem;
