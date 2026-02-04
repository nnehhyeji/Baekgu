import { useEffect, useRef } from 'react';
import useAuthStore from '../store/useAuthStore';
import { getUserInfo } from '../api/userApi';

/**
 * 사용자의 활동을 감지하여 일정 시간 간격으로 토큰 갱신을 시도하는 훅
 * @param {number} intervalMs 갱신 시도 간격 (기본값: 10분)
 */
const useActivityRefresh = (intervalMs = 10 * 60 * 1000) => {
    const { isAuthenticated } = useAuthStore();
    const lastRefreshTime = useRef(Date.now());

    useEffect(() => {
        // 로그인하지 않은 상태라면 작동하지 않음
        if (!isAuthenticated) return;

        const handleActivity = () => {
            const now = Date.now();
            
            // 마지막 갱신 시도로부터 설정한 시간(예: 10분)이 지났는지 확인
            if (now - lastRefreshTime.current > intervalMs) {
                lastRefreshTime.current = now;
                
                // 가벼운 API 호출 (호출 시 토큰이 만료되었다면 axios 인터셉터가 자동으로 갱신 처리)
                getUserInfo()
                    .then(() => console.log('[Session] Activity-based session refresh checked'))
                    .catch((err) => {
                        // 401 에러는 axios.js 에서 처리하므로 여기서는 로그만 출력
                        console.warn('[Session] Refresh check skipped or failed', err.message);
                    });
            }
        };

        // 감지할 사용자 이벤트 목록
        const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
        
        events.forEach(event => window.addEventListener(event, handleActivity));

        return () => {
            events.forEach(event => window.removeEventListener(event, handleActivity));
        };
    }, [isAuthenticated, intervalMs]);
};

export default useActivityRefresh;
