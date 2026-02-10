import { create } from 'zustand';

const useAuthStore = create((set) => ({
    user: null, // 로그인한 사용자 정보
    token: null, // 액세스 토큰
    isAuthenticated: false, // 로그인 여부

    isInitialized: false, // 앱 초기화 완료 여부
    lastSyncTime: 0, // 마지막 동기화 시간 (ms)

    // 로그인 액션
    login: (userInfo, token, refreshToken = null) => {
        // 토큰과 유저 정보를 로컬 스토리지에 저장
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(userInfo));

        if (refreshToken) {
            localStorage.setItem('refreshToken', refreshToken);
        }

        set({
            user: userInfo,
            token: token,
            isAuthenticated: true,
        });

        // 로그인 직후 최신 정보(크레딧 등) 동기화
        useAuthStore.getState().syncUser(true);
    },

    // 토큰 갱신 액션 (유저 정보는 그대로 유지)
    setAccessToken: (token) => {
        localStorage.setItem('token', token);
        set({ token: token });
    },

    // 로그아웃 액션
    logout: () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('refreshToken');

        set({
            user: null,
            token: null,
            isAuthenticated: false,
        });
    },

    // 앱 실행 시 초기화
    initialize: () => {
        const token = localStorage.getItem('token');
        const user = localStorage.getItem('user');

        if (token && user) {
            try {
                // 토큰과 유저 정보가 모두 있을 때만 로그인 복구
                set({
                    token: token,
                    user: JSON.parse(user),
                    isAuthenticated: true,
                    isInitialized: true
                });
                // 초기화 시 최신 정보(크레딧 등) 동기화
                useAuthStore.getState().syncUser();
            } catch (e) {
                // 파싱 에러 시 초기화
                console.error("Failed to parse user info:", e);
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                set({ token: null, user: null, isAuthenticated: false, isInitialized: true });
            }
        } else {
            set({ isInitialized: true });
        }
    },

    // 유저 정보 동기화 (크레딧 등 최신 정보)
    syncUser: async (force = false) => {
        const state = useAuthStore.getState();
        const { token, lastSyncTime, user } = state;
        if (!token) return user;

        const now = Date.now();
        // 강제 업데이트가 아니고, 마지막 동기화 후 30초가 지나지 않았으면 스킵
        if (!force && now - lastSyncTime < 30000) {
            return user;
        }

        try {
            // api -> axios -> useAuthStore 순환 참조를 방지하기 위해 동적 임포트 사용
            const { getMyPage } = await import('../api/userApi');
            const latestInfo = await getMyPage();

            localStorage.setItem('user', JSON.stringify(latestInfo));
            set({ user: latestInfo, lastSyncTime: now });
            return latestInfo;
        } catch (error) {
            console.error('Failed to sync user info:', error);
            return user; // 에러 발생 시 기존 정보 반환
        }
    }
}));


export default useAuthStore;
