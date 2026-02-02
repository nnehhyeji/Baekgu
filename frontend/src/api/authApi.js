import api from './axios';
import useAuthStore from '../store/useAuthStore';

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
        // 안전한 파라미터 전달을 위해 params 옵션 사용으로 통일
        const response = await api.get('/auth/oauth/github/callback', {
            params: { code }
        });
        return response;
    } catch (error) {
        throw error;
    }
};
// GitHub 계정 연동 (Callback) API
export const githubLink = async (code) => {
    try {
        // 백엔드 요청: GET /api/v1/auth/oauth/github/link?code=...
        // 계정 연동 시 인증 토큰(AccessToken) 필수 -> 명시적으로 헤더에 추가
        const token = useAuthStore.getState().token;

        const response = await api.get('/auth/oauth/github/link', {
            params: { code },
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        return response;
    } catch (error) {
        throw error;
    }
};
