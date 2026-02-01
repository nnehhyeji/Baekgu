import axios from 'axios';
import { API_BASE_URL } from '../constants/apiUrls';
import useAuthStore from '../store/useAuthStore';

// 1. Axios 인스턴스 생성
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 5000,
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
    return response;
  },
  (error) => {
    // 401 에러(인증 실패) 처리 예시
    if (error.response && error.response.status === 401) {
      console.error('인증이 만료되었습니다.');
      // 로그아웃 처리 또는 토큰 갱신 로직 추가
    }
    return Promise.reject(error);
  }
);

export default api;
