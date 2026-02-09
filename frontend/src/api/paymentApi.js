import api from './axios';
import { API_BASE_URL } from '@/constants/apiUrls';

/**
 * 결제 준비 API
 */
export const readyPayment = async (paymentReadyRequestDto) => {
    try {
        const response = await api.post(`${API_BASE_URL}/payments/ready`, paymentReadyRequestDto);
        return response.data;
    } catch (error) {
        // 보안 로깅: 민감한 데이터는 제외하고 상태 코드와 메시지만 기록
        const errorLog = {
            status: error.response?.status,
            code: error.response?.data?.errorCode,
            message: "결제 준비 중 오류가 발생했습니다." // 사용자용 메시지 고정
        };

        // 개발 환경에서만 상세 로그 출력 (선택 사항)
        if (import.meta.env.DEV) {
            console.error("DEBUG [readyPayment]:", error.response?.data || error.message);
        } else {
            console.error("ERROR [readyPayment]:", errorLog);
        }

        throw error; // 상위(Component)에서 toast 처리를 위해 throw 유지
    }
};

/**
 * 결제 승인 API
 */
export const confirmPayment = async (paymentConfirmRequestDto) => {
    try {
        const response = await api.post(
            `${API_BASE_URL}/payments/confirm`,
            paymentConfirmRequestDto,
            { timeout: 300000 } // 결제 승인은 최대 300초까지 대기하도록 설정
        );

        return response.data;
    } catch (error) {
        // 보안 로깅: 민감 정보 노출 방지
        const status = error.response?.status;
        const errorCode = error.response?.data?.errorCode;

        console.error(`[confirmPayment Failed] Status: ${status}, Code: ${errorCode}`);

        // 개발 환경(Local)에서만 상세 에러를 볼 수 있게 제한
        if (import.meta.env.DEV) {
            console.dir(error.response?.data);
        }

        throw error;
    }
};

/**
 * 프로모션 코드 적용 API
 */
export const applyPromotionCode = async (promotionCode) => {
    try {
        const response = await api.post(`${API_BASE_URL}/payments/promotions`, { promotionCode });
        return response.data;
    } catch (error) {
        console.error("[applyPromotionCode Failed]:", error.response?.data || error.message);
        throw error;
    }
};