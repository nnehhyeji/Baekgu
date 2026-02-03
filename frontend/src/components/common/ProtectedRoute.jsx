import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';
import { toast } from 'react-toastify';

const ProtectedRoute = () => {
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

    // 초기화 중일 수 있으므로 로딩 상태 확인이 필요할 수도 있지만, 
    // useAuthStore의 initialize는 동기적으로(localStorage 읽기) 동작하므로 일단 단순화
    // 만약 비동기라면 로딩 처리가 필요함

    if (!isAuthenticated) {
        // 토스트 메시지는 선택 사항 (너무 자주 뜨면 불편할 수 있음)
        // toast.info("로그인이 필요한 서비스입니다."); 
        // -> 렌더링 시마다 뜰 수 있어서 주의 필요. useEffect로 처리하거나 생략.
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
