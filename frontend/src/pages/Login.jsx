import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GitBranch, FileText, BarChart2, MessageCircle, Github, Heart, Layers, Bot } from 'lucide-react';
import InputGroup from '../components/common/InputGroup';
import StackedInputGroup from '../components/common/StackedInputGroup';
import Button from '../components/common/Button';
import useAuthStore from '../store/useAuthStore';
import { login as loginapi } from '../api/authApi';
import { getMyPage } from '../api/userApi'; // 유저 정보 조회 API (GitHub 연동 정보 포함)
import { toast } from 'react-toastify';
import { API_BASE_URL } from '../constants/apiUrls';

const Login = () => {
    const navigate = useNavigate();
    const { login, user } = useAuthStore();
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });
    const [rememberEmail, setRememberEmail] = useState(false);

    // 로그인 상태라면 홈으로 리다이렉트 (접근 제한), 아니라면 토큰 정리
    useEffect(() => {
        if (user) {
            navigate('/');
        } else {
            // 이미 로그인 페이지에 왔다면, 기존의 만료된/유효하지 않은 토큰이 남아있을 수 있으므로 정리한다.
            // 이렇게 하면 로그인 요청 시 Bearer 토큰이 잘못 날아가는 것을 방지함.
            useAuthStore.getState().logout();
        }
    }, [user, navigate]);

    // 이메일 기억하기 불러오기
    useEffect(() => {
        const savedEmail = localStorage.getItem('savedEmail');
        if (savedEmail) {
            setFormData(prev => ({ ...prev, email: savedEmail }));
            setRememberEmail(true);
        }
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleLogin = async () => {
        if (!formData.email || !formData.password) {
            toast.error('이메일과 비밀번호를 입력해주세요.');
            return;
        }

        try {
            // 1. 로그인 요청
            const response = await loginapi(formData);
            const accessToken = response.headers['authorization'] || response.data.data.accessToken;

            if (accessToken) {
                // 2. 이메일 기억하기 처리
                if (rememberEmail) {
                    localStorage.setItem('savedEmail', formData.email);
                } else {
                    localStorage.removeItem('savedEmail');
                }

                // 3. 토큰을 store에 저장하고 유저 정보 조회
                login({ email: formData.email }, accessToken);

                try {
                    const userInfo = await getMyPage();
                    login(userInfo, accessToken);
                } catch (userError) {
                    console.error('Failed to fetch user info:', userError);
                }

                toast.success('로그인되었습니다.');
            }
        } catch (error) {
            console.error('Login failed:', error);
            const errorMessage = error.response?.data?.message || '이메일 또는 비밀번호를 확인해주세요.';
            toast.error(errorMessage);
        }
    };

    const isFormValid = formData.email && formData.password;

    return (
        <div className="w-full min-h-[calc(100vh-64px)] flex">
            <div className="hidden md:block w-1/2 relative bg-black text-white min-h-[calc(100vh-64px)] overflow-hidden">
                <div className="absolute left-[64px] top-[30px] w-[600px] h-[138px] font-bold text-[50px] leading-[56px] flex flex-wrap items-center gap-0 tracking-[0.03em] text-white">
                    <span className="font-['Outfit']">F</span>
                    <span className="font-pixelify">U</span>
                    <span className="font-['Outfit']">ELIN</span>
                    <span className="font-pixelify">G</span>
                    <span className="font-['Outfit']">&nbsp;</span>
                    <span className="font-pixelify">Y</span>
                    <span className="font-['Outfit']">O</span>
                    <span className="font-pixelify">U</span>
                    <span className="font-['Outfit']">R</span>
                    <span className="basis-full"></span>
                    <span className="font-pixelify">D</span>
                    <span className="font-['Outfit']">EVEL</span>
                    <span className="font-pixelify">O</span>
                    <span className="font-['Outfit']">PER</span>
                    <span className="font-['Outfit'] ml-3">JOU</span>
                    <span className="font-pixelify">R</span>
                    <span className="font-['Outfit']">NEY</span>
                </div>

                {/* Decorative Elements Container - Centered at bottom */}
                {(() => {
                    const baseSize = 159; // 이 수치만 바꾸면 모든 요소의 크기와 위치가 비례해서 변합니다.
                    const hOffset = baseSize;
                    const vOffset = baseSize * 0.866; // 육각형 구조를 위한 높이값 (sin 60도)

                    return (
                        <div className="absolute left-1/2 -translate-x-1/2 bottom-0" style={{ width: `${baseSize * 4.5}px`, height: `${baseSize * 2.8}px` }}>

                            {/* Middle Row */}
                            {/* Ellipse 409 - Yellow with Git Branch */}
                            <div className="absolute flex items-center justify-center rounded-full bg-[#FAC871]"
                                style={{ width: `${baseSize}px`, height: `${baseSize}px`, left: `${baseSize * 0.5}px`, bottom: `${vOffset}px` }}>
                                <div style={{ width: `${baseSize * 0.61}px`, height: `${baseSize * 0.61}px` }} className="bg-black rounded-[15%] rotate-45 flex items-center justify-center">
                                    <GitBranch size={baseSize * 0.4} color="#FAC871" strokeWidth={2} className="-rotate-45" />
                                </div>
                            </div>

                            {/* Ellipse 407 - Border with Chat */}
                            <div className="absolute flex items-center justify-center rounded-full border-[3px] border-white box-border"
                                style={{ width: `${baseSize}px`, height: `${baseSize}px`, left: `${baseSize * 1.5}px`, bottom: `${vOffset}px` }}>
                                <MessageCircle size={baseSize * 0.5} color="#F37A27" strokeWidth={1.5} />
                            </div>

                            {/* Ellipse 411 - Purple with GitHub */}
                            <div className="absolute flex items-center justify-center rounded-full bg-[#C0A8E6]"
                                style={{ width: `${baseSize}px`, height: `${baseSize}px`, left: `${baseSize * 2.5}px`, bottom: `${vOffset}px` }}>
                                <div style={{ width: `${baseSize * 0.7}px`, height: `${baseSize * 0.7}px` }} className="bg-black rounded-full flex items-center justify-center">
                                    <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: `${baseSize * 0.48}px`, height: `${baseSize * 0.48}px` }} fill="#C0A8E6">
                                        <title>GitHub</title>
                                        <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                                    </svg>
                                </div>
                            </div>

                            {/* Ellipse 412 - Teal with Layers */}
                            <div className="absolute flex items-center justify-center rounded-full bg-[#4CA3AB]"
                                style={{ width: `${baseSize}px`, height: `${baseSize}px`, left: `${baseSize * 3.5}px`, bottom: `${vOffset}px` }}>
                                <Layers size={baseSize * 0.5} color="#F6E2BF" strokeWidth={1.5} />
                            </div>

                            {/* Bottom Row */}
                            {/* Ellipse 406 - Border with Chart */}
                            <div className="absolute flex items-center justify-center rounded-full border-[3px] border-white box-border"
                                style={{ width: `${baseSize}px`, height: `${baseSize}px`, left: '0px', bottom: '0px' }}>
                                <svg width={baseSize * 0.61} height={baseSize * 0.61} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <rect x="4" y="15" width="4.5" height="4.5" rx="2.25" fill="#FAC871" />
                                    <rect x="10" y="9" width="4.5" height="10.5" rx="2.25" fill="#FAC871" />
                                    <rect x="16" y="4" width="4.5" height="15.5" rx="2.25" fill="#FAC871" />
                                </svg>
                            </div>

                            {/* Ellipse 414 - Beige with Dog */}
                            <div className="absolute flex items-center justify-center rounded-full bg-[#F6E2BF] overflow-hidden"
                                style={{ width: `${baseSize}px`, height: `${baseSize}px`, left: `${baseSize}px`, bottom: '0px' }}>
                                <div style={{ width: `${baseSize * 0.61}px`, height: `${baseSize * 0.73}px`, backgroundImage: `url(/baekgu.png)`, filter: 'brightness(0)', marginTop: `${baseSize * 0.11}px` }} className="bg-cover bg-center" />
                            </div>

                            {/* Ellipse 408 - Border with Heart */}
                            <div className="absolute flex items-center justify-center rounded-full border-[3px] border-white box-border"
                                style={{ width: `${baseSize}px`, height: `${baseSize}px`, left: `${baseSize * 2}px`, bottom: '0px' }}>
                                <Heart size={baseSize * 0.52} color="#C0A8E6" strokeWidth={1.5} />
                            </div>

                            {/* Ellipse 413 - Orange with Bot/Face */}
                            <div className="absolute flex items-center justify-center rounded-full bg-[#F37A27]"
                                style={{ width: `${baseSize}px`, height: `${baseSize}px`, left: `${baseSize * 3}px`, bottom: '0px' }}>
                                <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: `${baseSize * 0.7}px`, height: `${baseSize * 0.7}px` }} fill="black">
                                    <title>GitHub Copilot</title>
                                    <path d="M23.922 16.997C23.061 18.492 18.063 22.02 12 22.02 5.937 22.02.939 18.492.078 16.997A.641.641 0 0 1 0 16.741v-2.869a.883.883 0 0 1 .053-.22c.372-.935 1.347-2.292 2.605-2.656.167-.429.414-1.055.644-1.517a10.098 10.098 0 0 1-.052-1.086c0-1.331.282-2.499 1.132-3.368.397-.406.89-.717 1.474-.952C7.255 2.937 9.248 1.98 11.978 1.98c2.731 0 4.767.957 6.166 2.093.584.235 1.077.546 1.474.952.85.869 1.132 2.037 1.132 3.368 0 .368-.014.733-.052 1.086.23.462.477 1.088.644 1.517 1.258.364 2.233 1.721 2.605 2.656a.841.841 0 0 1 .053.22v2.869a.641.641 0 0 1-.078.256Zm-11.75-5.992h-.344a4.359 4.359 0 0 1-.355.508c-.77.947-1.918 1.492-3.508 1.492-1.725 0-2.989-.359-3.782-1.259a2.137 2.137 0 0 1-.085-.104L4 11.746v6.585c1.435.779 4.514 2.179 8 2.179 3.486 0 6.565-1.4 8-2.179v-6.585l-.098-.104s-.033.045-.085.104c-.793.9-2.057 1.259-3.782 1.259-1.59 0-2.738-.545-3.508-1.492a4.359 4.359 0 0 1-.355-.508Zm2.328 3.25c.549 0 1 .451 1 1v2c0 .549-.451 1-1 1-.549 0-1-.451-1-1v-2c0-.549.451-1 1-1Zm-5 0c.549 0 1 .451 1 1v2c0 .549-.451 1-1 1-.549 0-1-.451-1-1v-2c0-.549.451-1 1-1Zm3.313-6.185c.136 1.057.403 1.913.878 2.497.442.544 1.134.938 2.344.938 1.573 0 2.292-.337 2.657-.751.384-.435.558-1.15.558-2.361 0-1.14-.243-1.847-.705-2.319-.477-.488-1.319-.862-2.824-1.025-1.487-.161-2.192.138-2.533.529-.269.307-.437.808-.438 1.578v.021c0 .265.021.562.063.893Zm-1.626 0c.042-.331.063-.628.063-.894v-.02c-.001-.77-.169-1.271-.438-1.578-.341-.391-1.046-.69-2.533-.529-1.505.163-2.347.537-2.824 1.025-.462.472-.705 1.179-.705 2.319 0 1.211.175 1.926.558 2.361.365.414 1.084.751 2.657.751 1.21 0 1.902-.394 2.344-.938.475-.584.742-1.44.878-2.497Z" />
                                </svg>
                            </div>
                        </div>
                    );
                })()}
            </div>

            <div className="right-panel w-full md:w-1/2 flex items-center justify-center bg-white px-6 py-10 overflow-y-auto">
                <div className="w-full max-w-[520px] flex flex-col items-center gap-8">
                    {/* 로고 영역 */}
                    <div className="text-center space-y-2">
                        <h2 className="text-xl font-medium text-gray-800">준비의 일상 속 매일 만나는 서비스</h2>
                        <h1 className="text-xl font-medium text-gray-800">당신 가까이에 백구</h1>
                    </div>

                    {/* Github Login Button */}
                    <Button
                        variant="outline-gray"
                        className="w-full"
                        onClick={() => {
                            localStorage.removeItem('oauth_origin');
                            const redirectUri = encodeURIComponent(`${window.location.origin}/login/callback`);
                            window.location.href = `${API_BASE_URL}/auth/oauth/github?redirect_uri=${redirectUri}`;
                        }}
                    >
                        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" xmlns="http://www.w3.org/2000/svg">
                            <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                        </svg>
                        Github으로 시작하기
                    </Button>

                    {/* Divider */}
                    <div className="w-full flex items-center gap-4">
                        <div className="flex-1 h-px bg-gray-200"></div>
                        <span className="text-xs text-[#A5A5A5]">또는</span>
                        <div className="flex-1 h-px bg-gray-200"></div>
                    </div>

                    {/* 로그인 폼 */}
                    <form className="w-full space-y-4" onSubmit={(e) => { e.preventDefault(); handleLogin(); }}>
                        <StackedInputGroup>
                            <InputGroup
                                placeholder="이메일"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                autoComplete="off"
                            />
                            <InputGroup
                                type="password"
                                placeholder="비밀번호"
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                showPasswordToggle={false}
                            />
                        </StackedInputGroup>

                        {/* 이메일 기억하기 체크박스 */}
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setRememberEmail(!rememberEmail)}
                                className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${rememberEmail ? 'bg-gray-800 border-gray-800 text-white' : 'bg-white border-gray-300'}`}
                            >
                                {rememberEmail && (
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
                                        <path fillRule="evenodd" d="M19.916 4.626a.75.75 0 01.208 1.04l-9 13.5a.75.75 0 01-1.154.114l-6-6a.75.75 0 011.06-1.06l5.353 5.353 8.493-12.74a.75.75 0 011.04-.207z" clipRule="evenodd" />
                                    </svg>
                                )}
                            </button>
                            <span
                                onClick={() => setRememberEmail(!rememberEmail)}
                                className="text-sm text-[#A5A5A5] cursor-pointer selection:bg-transparent"
                            >
                                이메일 기억하기
                            </span>
                        </div>

                        {/* 로그인 액션 버튼 */}
                        <Button
                            variant="primary"
                            type="submit"
                            className="!bg-[#C2BAB5] !text-white hover:!bg-[#AFA8A3] shadow-none"
                        >
                            로그인
                        </Button>

                        {/* 하단 링크 (회원가입, 비밀번호 찾기) */}
                        <div className="w-full flex items-center justify-between text-xs text-[#A5A5A5] pt-2">
                            <Link to="/signup" className="hover:underline">회원가입</Link>
                            <Link to="/find-password" className="hover:underline">비밀번호 찾기</Link>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Login;
