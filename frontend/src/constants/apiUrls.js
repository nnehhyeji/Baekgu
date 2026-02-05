// 환경변수 사용 (없으면 기본값 사용)
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://i14b111.p.ssafy.io/api/v1';

export const API_URLS = {
    AUTH: {
        LOGIN: 'auth/login',
        SIGNUP: 'auth/signup',
        LOGOUT: 'auth/logout',
    },
    JOB: {
        SEARCH: 'job-postings/search', // 검색 및 목록
        DETAIL: (id) => `job-postings/${id}`, // 상세
        RECOMMENDATION: (id) => `job-postings/${id}/reason`, // 추천 이유
    },
    BOARD: {
        LIST: 'board',
        DETAIL: (id) => `board/${id}`,
    },
    BOOKMARK: {
        DEFAULT: 'bookmarks',
    },
    USER: {
        INFO: 'users/info',
        MYPAGE: 'users/mypage',
        ME: 'users/me',
        PROFILE_IMAGE: 'users/profile-image',
    },
    AI_REPORT: {
        ANALYSIS: 'ai/recommendations/reports/analysis',
        DETAIL: (id) => `ai/recommendations/reports/${id}`,
        LIST: 'ai/recommendations/reports',
        LIST: 'ai/recommendations/reports',
        RECOMMENDED_JOBS: 'ai/recommendations/reports/job-postings',
        RECOMMENDED_JOBS_CUSTOM: (id) => `ai/recommendations/reports/job-postings/${id}`,
        STATUS: (id) => `ai/recommendations/reports/${id}/status`,
    },
    SINGLE_ANALYSIS: {
        DETAIL: (id) => `ai/analysis/detail/${id}`,
        SUMMARY: (id) => `ai/analysis/summary/${id}`, // customUserReportId 기반
    },
    GIT: {
        ALL_REPOS: 'git/users/repositories',
        ANALYZED_REPOS: 'git/analysis/repositories',
    },
    CHAT: {
        ROOMS: 'chat-rooms', // 목록 조회
        JOIN: (id) => `chat-rooms/${id}/join`, // 참여
        LEAVE: (id) => `chat-rooms/${id}`, // 나가기
        MESSAGES: (id) => `chat-rooms/${id}/messages`, // 히스토리
    },
    COVER_LETTER: {
        DEFAULT: 'cover-letters',
        DETAIL: (id) => `cover-letters/${id}`,
        CREATE: (jobId) => `cover-letters/${jobId}`,
        NAME: (id) => `cover-letters/${id}/name`,
        STATUS: (id) => `cover-letters/${id}/status`,
        QUESTIONS: (id) => `cover-letters/${id}/questions`,
        QUESTION_DETAIL: (clId, qId) => `cover-letters/${clId}/questions/${qId}`,
        ANSWERS: (clId, qId) => `cover-letters/${clId}/questions/${qId}/answers`,
        ANSWER_DETAIL: (clId, qId, vId) => `cover-letters/${clId}/questions/${qId}/answers/${vId}`,
        UPDATE_ANSWER: (clId, qId, vId) => `cover-letters/${clId}/questions/${qId}/answer/${vId}`,
        DELETE_VERSION: (clId, qId, vId) => `cover-letters/${clId}/questions/${qId}/answer/${vId}`,
        DRAFT_CREATE: (clId, qId) => `cover-letters/${clId}/questions/${qId}/first`,
        REVISE: (clId, qId) => `cover-letters/${clId}/questions/${qId}/revise`,
    },
    PAYMENTS: {
        READY: 'payments/ready',
        CONFIRM: 'payments/confirm',
    },
};

// 웹소켓 URL: API_BASE_URL이 상대 경로일 경우 window.location.origin을 기준으로 설정
export const WS_BASE_URL = (() => {
    try {
        // 절대 경로인 경우
        return new URL(API_BASE_URL).origin.replace(/^http/, 'ws') + '/ws';
    } catch (e) {
        // 상대 경로인 경우 (로컬 프록시 등)
        if (typeof window !== 'undefined') {
            return window.location.origin.replace(/^http/, 'ws') + '/ws';
        }
        return '';
    }
})();
