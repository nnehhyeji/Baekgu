import api from "./axios";
import { API_URLS } from '../constants/apiUrls';

// 공고 검색 및 목록 조회
export const searchJobPostings = async (params) => {
    try {
        const response = await api.get(API_URLS.JOB.SEARCH, {
            params: {
                keyword: params.keyword,
                companyType: params.companyType,
                careerType: params.careerType,
                // employmentType: params.employmentType, // 필요 시 추가
                excludeEndDate: params.excludeEndDate !== undefined ? params.excludeEndDate : true,
            }
        });
        // SuccessResponse 구조에 맞춰 데이터 반환
        return response.data.data; // { jobPostingResponseDtos: [] }
    } catch (error) {
        console.error('Job posting search error:', error);
        throw error;
    }
};

// 공고 상세 조회
export const getJobPostingDetail = async (id) => {
    try {
        const response = await api.get(API_URLS.JOB.DETAIL(id));
        return response;
    } catch (error) {
        throw error;
    }
};

// 공고 추천 이유 조회
export const getJobPostingRecommendation = async (id) => {
    try {
        const response = await api.get(API_URLS.JOB.RECOMMENDATION(id));
        return response;
    } catch (error) {
        throw error;
    }
};