import api from './axios';
import { API_URLS } from '../constants/apiUrls';

export const getCoverLetters = async (params) => {
    const response = await api.get(API_URLS.COVER_LETTER.DEFAULT, { params });
    return response.data;
};

export const createCoverLetter = async (jobPostingId) => {
    if (!jobPostingId) throw new Error("jobPostingId is required");
    const response = await api.post(API_URLS.COVER_LETTER.CREATE(jobPostingId));
    return response.data;
};

export const updateCoverLetterName = async (id, name) => {
    const response = await api.put(API_URLS.COVER_LETTER.NAME(id), { name });
    return response.data;
};

export const updateCoverLetterStatus = async (id, status) => {
    const response = await api.put(API_URLS.COVER_LETTER.STATUS(id), { status });
    return response.data;
};

export const deleteCoverLetter = async (id) => {
    const response = await api.delete(API_URLS.COVER_LETTER.DETAIL(id));
    return response.data;
};

export const getCoverLetterQuestions = async (coverLetterId) => {
    const response = await api.get(API_URLS.COVER_LETTER.QUESTIONS(coverLetterId));
    return response.data;
};

export const getQuestionDetail = async (coverLetterId, questionId) => {
    const response = await api.get(API_URLS.COVER_LETTER.QUESTION_DETAIL(coverLetterId, questionId));
    return response.data;
};

export const getAnswerVersions = async (coverLetterId, questionId) => {
    const response = await api.get(API_URLS.COVER_LETTER.ANSWERS(coverLetterId, questionId));
    return response.data;
};

export const getAnswerVersionDetail = async (coverLetterId, questionId, versionId) => {
    const response = await api.get(API_URLS.COVER_LETTER.ANSWER_DETAIL(coverLetterId, questionId, versionId));
    return response.data;
};

export const updateAnswerContent = async (coverLetterId, questionId, versionId, content) => {
    const response = await api.put(API_URLS.COVER_LETTER.UPDATE_ANSWER(coverLetterId, questionId, versionId), { content });
    return response.data;
};

export const deleteAnswerVersion = async (coverLetterId, questionId, versionId) => {
    const response = await api.delete(API_URLS.COVER_LETTER.DELETE_VERSION(coverLetterId, questionId, versionId));
    return response.data;
};

export const createCoverLetterDraft = async (coverLetterId, questionId, { singleAnalysisId, content = null, userPrompt }) => {
    const response = await api.post(API_URLS.COVER_LETTER.DRAFT_CREATE(coverLetterId, questionId), {
        singleAnalysisId,
        content,
        userPrompt
    }, {
        timeout: 60000
    });
    return response.data;
};

export const reviseCoverLetter = async (coverLetterId, questionId, { singleAnalysisId, content, userPrompt }) => {
    const response = await api.post(API_URLS.COVER_LETTER.REVISE(coverLetterId, questionId), {
        singleAnalysisId,
        content,
        userPrompt
    }, {
        timeout: 60000
    });
    return response.data;
};
