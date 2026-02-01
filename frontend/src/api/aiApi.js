import api from './axios';
import { API_URLS } from '../constants/apiUrls';

// 1. 맞춤 공고 리포트 분석 요청 (POST)
// Request Body가 Snake Case여야 함에 유의
export const requestAiAnalysis = async (data) => {
    // CamelCase -> snake_case 변환
    const requestBody = {
        owner_list: data.ownerList || [],
        repo_list: data.repoList || [],
        user_input_list: data.userInputList || [],
        position_list: data.positionList || [],
        framework_list: data.frameworkList || []
    };

    try {
        const response = await api.post(API_URLS.AI_REPORT.ANALYSIS, requestBody);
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
