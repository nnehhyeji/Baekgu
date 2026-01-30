import api from './axios';

// AuthController 매핑
// 기본 경로: /api/v1/auth

// 로그인 API
export const login = async (loginRequestDto) => {
    try {
        const response = await api.post('/auth/login', loginRequestDto);
        return response;
    } catch (error) {
        throw error;
    }
};

// 로그아웃 API
export const logout = async () => {
    try {
        const response = await api.post('/auth/logout');
        return response;
    } catch (error) {
        throw error;
    }
};

// GitHub 로그인 (Callback) API
export const githubLogin = async (code) => {
    try {
        // Backend: GET /api/v1/auth/oauth/github/callback?code=...
        const response = await api.get(`/auth/oauth/github/callback?code=${code}`);
        return response;
    } catch (error) {
        throw error;
    }
};
