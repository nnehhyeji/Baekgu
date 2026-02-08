import React, { useState, useCallback, useEffect } from 'react';
import useModalStore from '../../store/useModalStore';
import { Z_INDEX } from '../../constants/zIndex';

const GlobalConfirmModal = () => {
    const { isOpen, title, message, confirmText, cancelText, showCancel, onConfirm, onCancel, closeConfirm } = useModalStore();
    const [isLoading, setIsLoading] = useState(false);

    const handleConfirm = useCallback(async () => {
        if (isLoading) return;

        try {
            setIsLoading(true);
            if (onConfirm) {
                await onConfirm();
            }
            closeConfirm();
        } catch (error) {
            console.error("Modal confirm action failed:", error);
            // 에러 발생 시 모달 유지
        } finally {
            setIsLoading(false);
        }
    }, [isLoading, onConfirm, closeConfirm]);

    const handleCancel = useCallback(() => {
        if (isLoading) return;
        if (onCancel) onCancel();
        closeConfirm();
    }, [isLoading, onCancel, closeConfirm]);

    // 키보드 단축키 처리 (Enter: 확인, Esc: 취소)
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (!isOpen || isLoading) return;

            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleConfirm();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                handleCancel();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, isLoading, handleConfirm, handleCancel]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in"
            style={{ zIndex: Z_INDEX.MODAL }}
        >
            <div className="bg-white w-full max-w-[360px] rounded-[30px] shadow-2xl flex flex-col items-center p-8 transform transition-all animate-scale-up">
                {/* 아이콘 */}
                <div className="w-16 h-16 bg-[#F4F6DD] rounded-full flex items-center justify-center mb-5">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 22C17.5 22 22 17.5 22 12C22 6.5 17.5 2 12 2C6.5 2 2 6.5 2 12C2 17.5 6.5 22 12 22Z" stroke="#9FAA7C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M12 8V13" stroke="#9FAA7C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M12 16H12.01" stroke="#9FAA7C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </div>

                {/* 텍스트 */}
                <h3 className="text-[20px] font-bold text-[#1A1A1A] mb-3 font-['Wix_Madefor_Text'] text-center">
                    {title}
                </h3>
                <p className="text-[#666666] text-[15px] text-center mb-8 font-['Wix_Madefor_Text'] leading-relaxed whitespace-pre-wrap">
                    {message}
                </p>

                {/* 버튼 그룹 */}
                <div className="flex w-full gap-3">
                    {showCancel && (
                        <button
                            onClick={handleCancel}
                            disabled={isLoading}
                            className="flex-1 py-3 bg-[#F5F5F5] hover:bg-[#EAEAEA] text-[#7A7777] font-bold text-[15px] rounded-2xl transition-colors font-['Wix_Madefor_Text'] disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {cancelText}
                        </button>
                    )}
                    <button
                        onClick={handleConfirm}
                        disabled={isLoading}
                        className={`flex-1 py-3 bg-[#DBF06D] hover:brightness-95 text-[#1A1A1A] font-bold text-[15px] rounded-2xl transition-all shadow-md font-['Wix_Madefor_Text'] disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center ${!showCancel ? 'w-full' : ''}`}
                    >
                        {isLoading ? (
                            <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                        ) : confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default GlobalConfirmModal;
