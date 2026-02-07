import React, { useState, useEffect } from 'react';
import Modal from '../../common/Modal';

const EditReportModal = ({ isOpen, onClose, onSubmit, initialTitle }) => {
    const [title, setTitle] = useState('');
    const inputRef = React.useRef(null);

    useEffect(() => {
        setTitle(initialTitle || '');
    }, [initialTitle, isOpen]);

    useEffect(() => {
        if (isOpen) {
            setTimeout(() => inputRef.current?.focus(), 100);
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => { document.body.style.overflow = 'unset'; };
    }, [isOpen]);

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (!title.trim()) {
                // 간단한 알림 대신 토스트? 일단 alert 유지하거나 사용자 경험에 따라 조용히 무시
                alert("리포트 이름을 입력해주세요.");
                return;
            }
            onSubmit(title);
            // onSubmit 내부에서 모달 닫힘 처리가 없다면 여기서 onClose 호출 필요할 수 있음. 
            // AiAnalysisList.jsx에서 onSubmit 성공 시 setIsEditModalOpen(false) 하므로 여기서는 호출 안 해도 됨. 
            // 하지만 엔터 UX상 명시적으로 닫아주는 게 안전할 수 있음. 부모 로직 확인 결과: onSubmit -> API 호출 -> setIsEditModalOpen(false). 
            // 따라서 여기서 onClose() 호출은 중복될 수 있으나 에러 시에는 안 닫히는 게 맞음. 
            // 여기서는 onSubmit만 호출하면 됨.
        } else if (e.key === 'Escape') {
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center">
            {/* 배경 (클릭 시 닫힘) */}
            <div
                className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            />

            {/* 입력 영역 */}
            <div className="relative w-full max-w-3xl px-8 z-10 flex flex-col items-center">
                <div className="w-full relative group text-center">
                    <input
                        ref={inputRef}
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="리포트 이름을 입력하세요"
                        className="w-full bg-transparent border-b-2 border-[#DBF06D] focus:border-[#DBF06D] text-[#DBF06D] text-3xl font-light 
                                   placeholder-[#DBF06D]/30 py-4 px-2 outline-none transition-colors text-center font-['Wix_Madefor_Text']"
                    />
                </div>
                <p className="mt-4 text-[#DBF06D]/50 text-sm font-light font-['Wix_Madefor_Text']">
                    Enter를 눌러 저장, ESC로 취소
                </p>
            </div>
        </div>
    );
};

export default EditReportModal;
