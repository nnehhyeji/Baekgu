import api from './axios';
import { API_URLS } from '../constants/apiUrls';

// 1. 맞춤 공고 리포트 분석 요청 (POST)
// 파일 첨부가 가능하도록 FormData 사용
export const requestAiAnalysis = async (formData) => {
    try {
        // formData는 이미 호출하는 쪽에서 다 구성해서 옴
        const response = await api.post(API_URLS.AI_REPORT.ANALYSIS, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    } catch (error) {
        throw error;
    }
};

// 2. 맞춤 공고 리포트 리스트 조회 (GET)
export const getAiAnalysisList = async (page = 0, size = 5) => {
    try {
        const response = await api.get(API_URLS.AI_REPORT.LIST, {
            params: { page, size }
        });
        // params: page, size, sort? (기본값 사용)
        return response.data;
    } catch (error) {
        throw error;
    }
};

// 3. 맞춤 공고 리포트 상세(분석 내용) 조회 (GET)
// 현재는 userIdentity만 반환됨
export const getAiAnalysisDetail = async (reportId) => {
    try {
        const response = await api.get(API_URLS.AI_REPORT.DETAIL(reportId));
        return response.data;
    } catch (error) {
        throw error;
    }
};

// 4. 맞춤 공고 리포트 삭제 (DELETE)
export const deleteAiAnalysis = async (reportId) => {
    try {
        const response = await api.delete(API_URLS.AI_REPORT.DETAIL(reportId));
        return response.data;
    } catch (error) {
        throw error;
    }
};
