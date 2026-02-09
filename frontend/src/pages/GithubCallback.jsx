import React, { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { githubLogin, githubLink } from '../api/authApi';
import useAuthStore from '../store/useAuthStore';
import { toast } from 'react-toastify';

const GithubCallback = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { login, token: currentToken, refreshToken: currentRefreshToken } = useAuthStore(); // 기존 토큰 가져오기
    const isCalled = useRef(false);

    useEffect(() => {
        const code = searchParams.get('code');

        if (code) {
            if (isCalled.current) return;
            isCalled.current = true;

            handleAuthProcess(code);
        } else {
            console.error("인증 코드가 URL에 없습니다.");
            toast.error("잘못된 접근입니다.");
            navigate('/login');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams]);

    const handleAuthProcess = async (code) => {
        const origin = localStorage.getItem('oauth_origin');
        localStorage.removeItem('oauth_origin'); // 사용 후 즉시 제거

        try {
            // [시나리오 1] 마이페이지에서 '계정 연동'을 시도한 경우
            if (origin === '/mypage') {
                await handleLinkAccount(code);
                navigate('/mypage'); // 연동 후 마이페이지로 복귀
            }
            // [시나리오 2] 로그인 페이지에서 '소셜 로그인'을 시도한 경우
            else {
                await handleSocialLogin(code);
                navigate(origin || '/'); // 홈이나 원래 가려던 곳으로 이동
            }

        } catch (error) {
            console.error("GitHub Auth Failed:", error);
            const errorMessage = error.response?.data?.message || "인증에 실패했습니다.";
            toast.error(errorMessage);
            navigate(origin === '/mypage' ? '/mypage' : '/login');
        }
    };

    // 계정 연동 로직
    const handleLinkAccount = async (code) => {
        // Backend: GET /api/v1/auth/oauth/github/link?code=...
        const response = await githubLink(code);
        // [수정] 응답에서 accessToken, refreshToken도 함께 추출
        const { localLoginResponseDto, socialAccountResponseDto, accessToken, refreshToken } = response.data.data;

        // 사용자 정보 병합 및 스토어 업데이트
        // 연동 API는 토큰을 반환하지 않을 수 있음(null). 기존 토큰 유지.
        if (localLoginResponseDto) {
            const mergedUserInfo = {
                ...localLoginResponseDto,
                ...(socialAccountResponseDto && {
                    githubUrl: socialAccountResponseDto.githubUrl,
                    provider: socialAccountResponseDto.provider,
                    providerUserId: socialAccountResponseDto.providerUserId
                })
            };

            // [수정] 새 토큰이 있으면 교체하고, 없으면 기존 토큰 유지
            const newAccessToken = accessToken || currentToken;
            const newRefreshToken = refreshToken || currentRefreshToken;

            login(mergedUserInfo, newAccessToken, newRefreshToken);
            toast.success("GitHub 계정이 성공적으로 연동되었습니다.");
        }
    };

    // 소셜 로그인 로직 (기존)
    const handleSocialLogin = async (code) => {
        // Backend: GET /api/v1/auth/oauth/github/callback?code=...
        const response = await githubLogin(code);
        const { accessToken, refreshToken, localLoginResponseDto, socialAccountResponseDto } = response.data.data;

        if (accessToken && localLoginResponseDto) {
            const mergedUserInfo = {
                ...localLoginResponseDto,
                ...(socialAccountResponseDto && {
                    githubUrl: socialAccountResponseDto.githubUrl,
                    provider: socialAccountResponseDto.provider,
                    providerUserId: socialAccountResponseDto.providerUserId
                })
            };

            // 새 토큰과 유저 정보 저장
            login(mergedUserInfo, accessToken, refreshToken);
            toast.success("GitHub 로그인에 성공했습니다!");
        } else {
            throw new Error("로그인 데이터가 올바르지 않습니다.");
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
