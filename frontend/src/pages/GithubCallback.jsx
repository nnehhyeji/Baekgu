import React, { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { githubLogin } from '../api/authApi';
import useAuthStore from '../store/useAuthStore';
import { toast } from 'react-toastify';

const GithubCallback = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { login } = useAuthStore(); // Zustand store login action
    const isCalled = useRef(false); // Strict Mode 중복 호출 방지

    useEffect(() => {
        const code = searchParams.get('code');

        if (code) {
            // 이미 호출되었다면 중단 (중복 로그인 시도 방지)
            if (isCalled.current) return;
            isCalled.current = true;

            handleGithubLogin(code);
        } else {
            console.error("인증 코드가 URL에 없습니다.");
            toast.error("잘못된 접근입니다.");
            navigate('/login');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams]);

    const handleGithubLogin = async (code) => {
        try {
            // 1. 백엔드에 code를 전달하여 로그인 시도 (토큰 발급 요청)
            // Backend Path: GET /api/v1/auth/oauth/github/callback?code=...
            const response = await githubLogin(code);

            // 2. 응답 데이터 추출
            // 명세: { message, data: { accessToken, refreshToken, localLoginResponseDto, socialAccountResponseDto } }
            const { accessToken, refreshToken, localLoginResponseDto, socialAccountResponseDto } = response.data.data;

            if (accessToken && localLoginResponseDto) {
                // 3. 소셜 계정 정보를 사용자 정보에 병합
                const mergedUserInfo = {
                    ...localLoginResponseDto,
                    ...(socialAccountResponseDto && {
                        githubUrl: socialAccountResponseDto.githubUrl,
                        provider: socialAccountResponseDto.provider,
                        providerUserId: socialAccountResponseDto.providerUserId
                    })
                };

                // 4. 상태 관리 스토어에 유저 정보와 토큰 저장
                login(mergedUserInfo, accessToken, refreshToken);

                toast.success("GitHub 로그인에 성공했습니다!");

                const origin = localStorage.getItem('oauth_origin');
                localStorage.removeItem('oauth_origin');
                navigate(origin || '/'); // 원래 위치 혹은 홈으로 이동
            } else {
                throw new Error("로그인 데이터가 올바르지 않습니다.");
            }

        } catch (error) {
            console.error("GitHub Login Failed:", error);
            // 백엔드 에러 메시지 표시
            const errorMessage = error.response?.data?.message || "GitHub 연동에 실패했습니다.";
            toast.error(errorMessage);

            const origin = localStorage.getItem('oauth_origin');
            localStorage.removeItem('oauth_origin');
            navigate(origin || '/login'); // 실패 시 원래 위치(마이페이지) 혹은 로그인으로 이동
        }
    };

    return (
        <div className="flex flex-col items-center justify-center h-screen bg-white">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-100 border-t-gray-800 mb-4"></div>
            <p className="text-gray-600 font-medium">GitHub와 안전하게 연결 중입니다...</p>
        </div>
    );
};

export default GithubCallback;
