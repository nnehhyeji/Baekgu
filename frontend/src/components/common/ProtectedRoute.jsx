import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';
import { toast } from 'react-toastify';

const ProtectedRoute = () => {
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    const isInitialized = useAuthStore((state) => state.isInitialized);

    // 초기화 중이면 로딩 표시
    if (!isInitialized) {
        return <div className="flex justify-center items-center min-h-screen">Loading...</div>;
    }

    if (!isAuthenticated) {
        // 토스트 메시지는 선택 사항 (너무 자주 뜨면 불편할 수 있음)
        // toast.info("로그인이 필요한 서비스입니다."); 
        // -> 렌더링 시마다 뜰 수 있어서 주의 필요. useEffect로 처리하거나 생략.
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
