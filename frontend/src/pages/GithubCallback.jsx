import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { githubLogin } from '../api/authApi';
import useAuthStore from '../store/useAuthStore';
import { toast } from 'react-toastify';

const GithubCallback = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const login = useAuthStore((state) => state.login); // Zustand store login action
    const isCalled = React.useRef(false); // 중복 호출 방지 ref

    useEffect(() => {
        const code = searchParams.get('code');

        if (code) {
            // 이미 호출되었다면 중단 (Strict Mode 대응)
            if (isCalled.current) return;
            isCalled.current = true;

            handleGithubLogin(code);
        } else {
            console.error("No code found in URL");
            toast.error("잘못된 접근입니다.");
            navigate('/login');
        }
    }, []);

    const handleGithubLogin = async (code) => {
        try {
            const response = await githubLogin(code);

            // Backend Response Structure:
            // { success: true, data: { accessToken: "...", refreshToken: "...", localLoginResponseDto: { ... } } }
            // 혹은 바로 data 객체일 수도 있음 (SuccessResponse 구조 확인 필요)

            // SuccessResponse { message, data }
            const { accessToken, refreshToken, localLoginResponseDto } = response.data.data;

            // Zustand Store에 저장 (User info, Token 등)
            // Zustand의 login 함수가 (user, token)을 받는지 확인 필요하지만, 보통 user 객체와 token을 저장함
            login(localLoginResponseDto, accessToken);

            // 로컬 스토리지에 리프레시 토큰 저장 (필요 시)
            // 보통 AuthStore 내부에서 처리하거나 직접 저장
            localStorage.setItem('refreshToken', refreshToken);

            toast.success("GitHub 로그인 성공!");
            navigate('/');
        } catch (error) {
            console.error("GitHub Login Failed:", error);
            toast.error("로그인에 실패했습니다.");
            navigate('/login');
        }
    };

    return (
        <div className="flex flex-col items-center justify-center h-screen">
            <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-gray-900 mb-4"></div>
            <p className="text-xl font-semibold">로그인 중입니다...</p>
        </div>
    );
};

export default GithubCallback;
