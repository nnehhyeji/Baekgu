import api from './axios';

// 1. 회원가입 API
export const signup = (signupRequestDto) => {
    // /api를 제거하고 /users로 시작합니다.
    return api.post('/users/signup', signupRequestDto);
};

// 2. 닉네임 중복 확인 API
export const checkNickname = (nickname) => {
    return api.post('/users/validation/nickname', { nickname });
};

// 3. 이메일 중복 확인 API
export const checkEmail = (email) => {
    return api.post('/users/check/emails', { email });
};

// 4. 이메일 인증번호 발송 API
export const sendEmailCode = (email) => {
    // 이미 잘 작성되어 있던 부분입니다.
    return api.post('/users/email-verifications/request', { email });
};

// 5. 이메일 인증번호 검증 API
export const verifyEmailCode = (email, code) => {
    return api.post('/users/email-verifications', { email, code });
};

// 6. 임시 비밀번호 발급 API
export const sendTempPassword = (email) => {
    return api.post('/users/temp/password', { email });
};