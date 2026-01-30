import api from './axios';

// UserController 매핑
// 기본 경로: /api/v1/users/

// 회원가입 API
export const signup = async (signupRequestDto) => {
    try {
        // UserController: @PostMapping("/signup") -> /api/v1/users/signup
        const response = await api.post('/users/signup', signupRequestDto);
        return response;
    } catch (error) {
        throw error;
    }
};

// 닉네임 중복 확인 API
export const checkNickname = async (nickname) => {
    try {
        const response = await api.post('/users/validation/nickname', { nickname });
        return response;
    } catch (error) {
        throw error;
    }
};

// 이메일 중복 확인 API
export const checkEmail = async (email) => {
    try {
        const response = await api.post('/users/check/emails', { email });
        return response;
    } catch (error) {
        throw error;
    }
};

// 이메일 인증번호 발송 API
export const sendEmailCode = async (email) => {
    try {
        const response = await api.post('/users/email-verifications/request', { email });
        return response;
    } catch (error) {
        throw error;
    }
};

// 이메일 인증번호 검증 API
export const verifyEmailCode = async (email, code) => {
    try {
        // Backend DTO: CheckEmailCodeRequestDto { email, code }
        const response = await api.post('/users/email-verifications', { email, code });
        return response;
    } catch (error) {
        throw error;
    }
};

// 임시 비밀번호 발급 API
export const sendTempPassword = async (email) => {
    try {
        // Backend DTO: TempPasswordRequestDto { email } (이름 불필요)
        const response = await api.post('/users/temp/password', { email });
        return response;
    } catch (error) {
        throw error;
    }
};

// 유저 정보 조회 API (Access Token 필요)
export const getUserInfo = async () => {
    try {
        const response = await api.get('/users/info');
        return response;
    } catch (error) {
        throw error;
    }
};
