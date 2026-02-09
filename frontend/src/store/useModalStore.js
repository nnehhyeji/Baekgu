
import { create } from 'zustand';

/**
 * useModalStore
 * 
 * 전역 Confirm 모달의 상태를 관리합니다.
 * openConfirm: 모달 열기 (message, onConfirm, onCancel, confirmText, cancelText 설정 가능)
 * closeConfirm: 모달 닫기
 */
const useModalStore = create((set) => ({
    isOpen: false,
    message: '',
    title: '알림',
    confirmText: '확인',
    cancelText: '취소',
    showCancel: true, // 취소 버튼 보이기 여부 (alert 대용 시 false)
    onConfirm: null,
    onCancel: null,

    openConfirm: ({
        title = '알림',
        message,
        confirmText = '확인',
        cancelText = '취소',
        showCancel = true,
        onConfirm,
        onCancel
    }) => set({
        isOpen: true,
        title,
        message,
        confirmText,
        cancelText,
        showCancel,
        onConfirm,
        onCancel
    }),

    closeConfirm: () => set({ isOpen: false, onConfirm: null, onCancel: null }),
}));

export default useModalStore;
