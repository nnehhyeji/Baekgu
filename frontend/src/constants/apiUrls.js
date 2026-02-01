// 환경변수 사용 (없으면 기본값 사용)
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1';

export const API_URLS = {
    AUTH: {
        LOGIN: '/auth/login',
        SIGNUP: '/auth/signup',
        LOGOUT: '/auth/logout',
    },
    JOB: {
        SEARCH: '/job-postings/search', // 검색 및 목록
        DETAIL: (id) => `/job-postings/${id}`, // 상세
        RECOMMENDATION: (id) => `/job-postings/${id}/reason`, // 추천 이유
    },
    BOARD: {
        LIST: '/board',
        DETAIL: (id) => `/board/${id}`,
    },
    BOOKMARK: {
        DEFAULT: '/bookmarks',
    },
    USER: {
        INFO: '/users/info',
        MYPAGE: '/users/mypage',
        ME: '/users/me',
        PROFILE_IMAGE: '/users/profile-image',
    },
    AI_REPORT: {
        ANALYSIS: '/ai/recommendations/reports/analysis',
        DETAIL: (id) => `/ai/recommendations/reports/${id}`,
        LIST: '/ai/recommendations/reports',
    },
    GIT: {
        ALL_REPOS: '/git/users/repositories',
        ANALYZED_REPOS: '/git/users/analysis/repositories',
    },
    CHAT: {
        ROOMS: '/chat-rooms', // 목록 조회
        JOIN: (id) => `/chat-rooms/${id}/join`, // 참여
        LEAVE: (id) => `/chat-rooms/${id}`, // 나가기
        MESSAGES: (id) => `/chat-rooms/${id}/messages`, // 히스토리
    },
};

// 웹소켓 URL: API_BASE_URL의 프로토콜/호스트만 가져와서 /ws 붙임
// 예: http://localhost:8080/api/v1 -> http://localhost:8080/ws
export const WS_BASE_URL = new URL(API_BASE_URL).origin.replace(/^http/, 'ws') + '/ws';
