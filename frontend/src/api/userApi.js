import api from './axios';
import { API_URLS } from '../constants/apiUrls';

// UserController 매핑
// 기본 경로: /api/v1/users/

// 회원가입 API
export const signup = async (signupRequestDto) => {
    try {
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
        const response = await api.post('/users/email-verifications', { email, code });
        return response;
    } catch (error) {
        throw error;
    }
};

// 임시 비밀번호 발급 API
export const sendTempPassword = async (email) => {
    try {
        const response = await api.post('/users/temp/password', { email });
        return response;
    } catch (error) {
        throw error;
    }
};

// 유저 정보 확인(간단 정보) - Authorization 헤더 필요
// GET /api/v1/users/info
export const getUserInfo = async () => {
    try {
        const response = await api.get(API_URLS.USER.INFO);
        // 백엔드: SuccessResponse { message, data: UserInfoResponseDto }
        return response.data.data;
    } catch (error) {
        throw error;
    }
};

// 마이페이지 상세 정보 조회
// GET /api/v1/users/mypage
export const getMyPage = async () => {
    try {
        const response = await api.get(API_URLS.USER.MYPAGE);
        // 백엔드: SuccessResponse { message, data: MyPageResponseDto }
        return response.data.data;
    } catch (error) {
        throw error;
    }
};

// 마이페이지 유저 정보 수정
// PATCH /api/v1/users/me
// Body: description, team, nickname, password(nullable), phoneNumber
export const updateMyPage = async (data) => {
    try {
        const response = await api.patch(API_URLS.USER.ME, data);
        // 백엔드: SuccessResponse { message, data: UpdateMyPageResponseDto }
        return response.data.data;
    } catch (error) {
        throw error;
    }
};

// 프로필 이미지 수정
// PUT /api/v1/users/profile-image
export const updateProfileImage = async (file) => {
    try {
        const formData = new FormData();
        formData.append('profile-image', file);
        const response = await api.put(API_URLS.USER.PROFILE_IMAGE, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        // 백엔드: SuccessResponse { message, data: profileImageUrl(String) }
        return response.data.data;
    } catch (error) {
        throw error;
    }
};

// 프로필 이미지 삭제
// DELETE /api/v1/users/profile-image
export const deleteProfileImage = async () => {
    try {
        const response = await api.delete(API_URLS.USER.PROFILE_IMAGE);
        return response.data.data;
    } catch (error) {
        throw error;
    }
};
