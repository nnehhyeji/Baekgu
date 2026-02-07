
import React from 'react';
import useModalStore from '../../store/useModalStore';

const GlobalConfirmModal = () => {
    const { isOpen, title, message, confirmText, cancelText, showCancel, onConfirm, onCancel, closeConfirm } = useModalStore();

    if (!isOpen) return null;

    const handleConfirm = () => {
        if (onConfirm) onConfirm();
        closeConfirm();
    };

    const handleCancel = () => {
        if (onCancel) onCancel();
        closeConfirm();
    };

    return (
        <div className="fixed inset-0 z-[10002] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
            <div className="bg-white w-full max-w-[360px] rounded-[30px] shadow-2xl flex flex-col items-center p-8 transform transition-all animate-scale-up">
                {/* 아이콘 (기본적으로 느낌표나 체크 등을 사용 - 여기서는 느낌표 사용) */}
                <div className="w-16 h-16 bg-[#F4F6DD] rounded-full flex items-center justify-center mb-5">
                    {/* SVG Icon */}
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
                            className="flex-1 py-3 bg-[#F5F5F5] hover:bg-[#EAEAEA] text-[#7A7777] font-bold text-[15px] rounded-2xl transition-colors font-['Wix_Madefor_Text']"
                        >
                            {cancelText}
                        </button>
                    )}
                    <button
                        onClick={handleConfirm}
                        className={`flex-1 py-3 bg-[#DBF06D] hover:brightness-95 text-[#1A1A1A] font-bold text-[15px] rounded-2xl transition-all shadow-md font-['Wix_Madefor_Text'] ${!showCancel ? 'w-full' : ''}`}
                    >
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default GlobalConfirmModal;
