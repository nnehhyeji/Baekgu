// 환경변수 사용 (없으면 기본값 사용)
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

export const API_URLS = {
    AUTH: {
        LOGIN: '/auth/login',
        SIGNUP: '/auth/signup',
        LOGOUT: '/auth/logout',
    },
    BOARD: {
        LIST: '/board',
        DETAIL: (id) => `/board/${id}`,
    },
    BOOKMARK: {
        DEFAULT: '/bookmarks',
    },
    USER: {
        PROFILE: '/user/profile',
    },
};
