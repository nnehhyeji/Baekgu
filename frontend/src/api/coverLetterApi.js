import api from './axios';

export const getCoverLetters = async (params) => {
    const response = await api.get('/v1/cover-letters', { params });
    return response.data;
};

export const updateCoverLetterName = async (id, name) => {
    const response = await api.patch(`/v1/cover-letters/${id}/name`, { name });
    return response.data;
};

export const deleteCoverLetter = async (id) => {
    const response = await api.delete(`/v1/cover-letters/${id}`);
    return response.data;
};
