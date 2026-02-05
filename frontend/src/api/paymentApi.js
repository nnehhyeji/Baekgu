import api from './axios';

/**
 * 결제 준비 API
 */
export const readyPayment = async (paymentReadyRequestDto) => {
    try {
        // 문자열 뒤에 경로를 직접 붙입니다.
        // 결과 예시: "/api/v1/payments/ready"
        const url = import.meta.env.VITE_PROXY_TARGET
        const response = await api.post(`${url}/api/v1/payments/ready`, paymentReadyRequestDto);
        return response.data;
    } catch (error) {
        console.error("readyPayment 에러 상세:", error.response || error);
        throw error;
    }
};

/**
 * 결제 승인 API
 */
export const confirmPayment = async (paymentConfirmRequestDto) => {
    try {
        const url = import.meta.env.VITE_PROXY_TARGET
        const response = await api.post(`${url}/api/v1/payments/confirm`, paymentConfirmRequestDto);
        return response.data;
    } catch (error) {
        console.error("confirmPayment 에러 상세:", error.response || error);
        throw error;
    }
};
