import api from './axios';
import { API_URLS } from '../constants/apiUrls';

export const getChatRooms = async () => {
    try {
        const response = await api.get(API_URLS.CHAT.ROOMS);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const joinChatRoom = async (jobPostingId) => {
    try {
        const response = await api.post(API_URLS.CHAT.JOIN(jobPostingId));
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const leaveChatRoom = async (chatRoomId) => {
    try {
        // 명세에 Method 미기재, 통상적으로 DELETE 사용 -> PATCH라고 함
        const response = await api.patch(API_URLS.CHAT.LEAVE(chatRoomId));
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const getChatMessages = async (chatRoomId, requestParams = {}) => {
    try {
        let params = { size: 40 };

        if (requestParams && typeof requestParams === 'object') {
            params = { ...params, ...requestParams };
        } else if (requestParams) {
            // 예전 방식으로 cursor 값만 넘어온 경우
            params.cursor = requestParams;
        }

        const response = await api.get(API_URLS.CHAT.MESSAGES(chatRoomId), { params });
        return response.data;
    } catch (error) {
        throw error;
    }
};
