import api from './axios';

const BASE_URL = '/api/v1/bookmarks';

// 1. 북마크 폴더 목록 조회
export const getFolders = async () => {
    const response = await api.get(BASE_URL);
    return response.data; // 예상 반환값: [{ bookmarkFolderId: 1, name: '...' }, ...]
};

// 2. 북마크 폴더 생성
export const createFolder = async (name) => {
    const response = await api.post(BASE_URL, { name });
    return response.data;
};

// 3. 북마크 폴더 수정
export const updateFolder = async (bookmarkFolderId, name) => {
    const response = await api.put(`${BASE_URL}/${bookmarkFolderId}`, { name });
    return response.data;
};

// 4. 북마크 폴더 삭제
export const deleteFolder = async (bookmarkFolderId) => {
    const response = await api.delete(`${BASE_URL}/${bookmarkFolderId}`);
    return response.data;
};

// 5. 공고 북마크 추가
export const addBookmark = async (bookmarkFolderId, jobPostingId) => {
    const response = await api.post(`${BASE_URL}/${bookmarkFolderId}/job-postings/${jobPostingId}`);
    return response.data;
};

// 6. 공고 북마크 해제
export const removeBookmark = async (bookmarkFolderId, jobPostingId) => {
    const response = await api.delete(`${BASE_URL}/${bookmarkFolderId}/job-postings/${jobPostingId}`);
    return response.data;
};
