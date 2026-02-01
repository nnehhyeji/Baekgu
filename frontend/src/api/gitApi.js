import api from './axios';
import { API_URLS } from '../constants/apiUrls';

// 1. Github 유저 모든 레포지토리 리스트 호출 (GET)
export const getAllRepositories = async () => {
    try {
        const response = await api.get(API_URLS.GIT.ALL_REPOS);
        return response.data;
    } catch (error) {
        throw error;
    }
};

// 2. Github 분석된 레포지토리 리스트 호출 (GET)
export const getAnalyzedRepositories = async () => {
    try {
        const response = await api.get(API_URLS.GIT.ANALYZED_REPOS);
        return response.data;
    } catch (error) {
        throw error;
    }
};
