import axios from 'axios';
import { toast } from 'react-toastify';
import { API_BASE_URL } from '../constants/apiUrls';
import useAuthStore from '../store/useAuthStore';

import { getNewTokenIfValid } from '../utils/authUtils';

// 1. Axios 인스턴스 생성
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000, // 15초로 연장
  withCredentials: true, // 쿠키를 포함하여 요청 (CORS 환경에서 세션 유지)
  headers: {
    'Content-Type': 'application/json',
  },
});

// 2. 요청 인터셉터 (Request Interceptor)
api.interceptors.request.use(
  (config) => {
    // 저장된 토큰이 있다면 헤더에 추가
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 3. 응답 인터셉터 (Response Interceptor)
api.interceptors.response.use(
  (response) => {
    // 백엔드에서 자동 갱신된 토큰이 헤더에 있다면 스토어 업데이트
    const newAccessToken = response.headers['authorization'];

    if (newAccessToken) {
      const currentToken = useAuthStore.getState().token;
      const tokenToUpdate = getNewTokenIfValid(newAccessToken, currentToken);

      if (tokenToUpdate) {
        useAuthStore.getState().setAccessToken(tokenToUpdate);
        // console.log("Silent Token Refresh Success");
      }
    }
    return response;
  },
  (error) => {
    // 상세 에러 로깅 (디버깅용)
    if (error.response) {
      console.error(`[API Error] ${error.config.method.toUpperCase()} ${error.config.url} - Status: ${error.response.status}`);
      if (error.response.status === 404) {
        console.warn("요청한 URI를 찾을 수 없습니다. API 경로 설정을 확인해주세요.");
      }
    }

    // 401 에러(인증 실패) 처리
    if (error.response && error.response.status === 401) {
      console.error('인증이 만료되었습니다.');
      useAuthStore.getState().logout();
      toast.error('아이디 혹은 비밀번호가 일치하지 않습니다.');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
