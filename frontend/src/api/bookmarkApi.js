import api from './axios';

import { API_URLS } from '../constants/apiUrls';

const BASE_URL = API_URLS.BOOKMARK.DEFAULT;

// 1. 북마크 폴더 목록 조회
export const getFolders = async () => {
    const response = await api.get(BASE_URL);
    // 백엔드: { bookmarkFolders: [...] } 구조
    return response.data.data.bookmarkFolders;
};

// 2. 북마크 폴더 생성 (반환값: 폴더 이름 String)
export const createFolder = async (folderName) => {
    const response = await api.post(BASE_URL, { folderName });
    return response.data.data;
};

// 3. 북마크 폴더 수정
export const updateFolder = async (bookmarkFolderId, folderName) => {
    const response = await api.put(`${BASE_URL}/${bookmarkFolderId}`, { folderName });
    return response.data.data;
};

// 4. 북마크 폴더 삭제
export const deleteFolder = async (bookmarkFolderId) => {
    const response = await api.delete(`${BASE_URL}/${bookmarkFolderId}`);
    return response.data.data;
};

// 5. 공고 북마크 추가
export const addBookmark = async (bookmarkFolderId, jobPostingId) => {
    const response = await api.post(`${BASE_URL}/${bookmarkFolderId}/job-postings/${jobPostingId}`);
    return response.data.data;
};

// 6. 공고 북마크 해제
export const removeBookmark = async (bookmarkFolderId, jobPostingId) => {
    const response = await api.delete(`${BASE_URL}/${bookmarkFolderId}/job-postings/${jobPostingId}`);
    return response.data.data;
};

// 7. 공고의 폴더별 북마크 상태 조회 (폴더 목록 + 북마크 여부)
export const getFoldersWithBookmarkStatus = async (jobPostingId) => {
    const response = await api.get(`${BASE_URL}/job-postings/${jobPostingId}`);
    // 백엔드: { isBookmarkedBookmarkFolderResponseDtoList: [...] } 구조
    return response.data.data.isBookmarkedBookmarkFolderResponseDtoList;
};

// 8. 폴더 내 공고 목록 조회
export const getJobPostingsInFolder = async (folderId) => {
    // GET /api/bookmarks/{folderId}
    const response = await api.get(`${BASE_URL}/${folderId}`);
    // 백엔드: BookmarkListPageResponseDto { bookmarks: [], ... }
    return response.data.data;
};
