import api from './axios';
import { API_URLS } from '../constants/apiUrls';

// 1. 맞춤 공고 리포트 분석 요청 (POST)
// 파일 첨부가 가능하도록 FormData 사용
export const requestAiAnalysis = async (formData) => {
    try {
        // formData는 이미 호출하는 쪽에서 다 구성해서 옴
        // Content-Type 헤더를 제거하여 axios가 자동으로 boundary를 설정하도록 함
        const response = await api.post(API_URLS.AI_REPORT.ANALYSIS, formData, {
            headers: {
                'Content-Type': undefined
            }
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

// 4.5 맞춤 공고 리포트 이름 수정 (PUT)
export const updateAiAnalysisName = async (reportId, newName) => {
    try {
        const response = await api.put(API_URLS.AI_REPORT.DETAIL(reportId), {
            updateReportName: newName
        });
        return response.data;
    } catch (error) {
        throw error;
    }
};
// 5. 단일 분석 카드 요약 리스트 조회 (GET)
export const getAiAnalysisSummaryList = async (reportId) => {
    try {
        const response = await api.get(API_URLS.SINGLE_ANALYSIS.SUMMARY(reportId));
        return response.data;
    } catch (error) {
        throw error;
    }
};

// 6. 맞춤 공고 조회 (GET)
export const getRecommendedJobs = async () => {
    try {
        const response = await api.get(API_URLS.AI_REPORT.RECOMMENDED_JOBS);
        return response.data;
    } catch (error) {
        throw error;
    }
};

// 6.5. 맞춤 공고 조회 (Custom Report ID 기반)
export const getCustomRecommendedJobs = async (reportId) => {
    try {
        const response = await api.get(API_URLS.AI_REPORT.RECOMMENDED_JOBS_CUSTOM(reportId));
        return response.data;
    } catch (error) {
        throw error;
    }
};

// 7. 단일 분석 카드 상세 조회 (GET) - 레포 키워드 등 추출용
export const getSingleAnalysisDetail = async (singleAnalysisId) => {
    try {
        const response = await api.get(API_URLS.SINGLE_ANALYSIS.DETAIL(singleAnalysisId));
        return response.data;
    } catch (error) {
        throw error;
    }
};

// 8. 리포트 생성 상태 조회 (GET)
export const getReportStatus = async (reportId) => {
    try {
        const response = await api.get(API_URLS.AI_REPORT.STATUS(reportId));
        return response.data;
    } catch (error) {
        throw error;
    }
};
