import { create } from 'zustand';

const useAuthStore = create((set) => ({
    user: null, // 로그인한 사용자 정보
    token: null, // 액세스 토큰
    isAuthenticated: false, // 로그인 여부

    // 로그인 액션
    login: (userInfo, token) => {
        // 토큰을 로컬 스토리지에 저장 (선택 사항, 영속성 유지용)
        localStorage.setItem('token', token);

        set({
            user: userInfo,
            token: token,
            isAuthenticated: true,
        });
    },

    // 로그아웃 액션
    logout: () => {
        localStorage.removeItem('token');

        set({
            user: null,
            token: null,
            isAuthenticated: false,
        });
    },

    // 앱 실행 시 초기화 (예: 로컬스토리지에서 토큰 복구)
    initialize: () => {
        const token = localStorage.getItem('token');
        if (token) {
            // 필요하다면 여기서 토큰 유효성 검사 API 호출 가능
            set({ token: token, isAuthenticated: true });
        }
    }
}));

export default useAuthStore;
