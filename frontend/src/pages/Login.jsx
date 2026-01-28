import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import InputGroup from '../components/common/InputGroup';
import Button from '../components/common/Button';
import useAuthStore from '../store/useAuthStore';

const Login = () => {
    const navigate = useNavigate();
    const { login, user } = useAuthStore();
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });
    const [rememberEmail, setRememberEmail] = useState(false);

    // 로그인 상태라면 홈으로 리다이렉트 (접근 제한)
    useEffect(() => {
        if (user) {
            navigate('/');
        }
    }, [user, navigate]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleLogin = () => {
        // Mock Login Logic
        // In a real app, you would validate against backend here
        if (!formData.email || !formData.password) {
            alert('이메일과 비밀번호를 입력해주세요.');
            return;
        }

        // Success: Set global user state and redirect
        // [임시] 닉네임이 입력되었다면 로그인 성공 처리 (백엔드 연동 전)
        login({ nickname: 'jiwoo' }, 'mock-access-token');
    };

    const isFormValid = formData.email && formData.password;

    return (
        <div className="w-full flex flex-col items-center justify-center min-h-[calc(100vh-64px)] bg-white px-4 py-10">
            <div className="w-full max-w-[600px] flex flex-col items-center gap-8">
                {/* 로고 영역 */}
                <div className="text-center space-y-2">
                    <h2 className="text-xl font-medium text-gray-800">준비의 일상 속 매일 만나는 서비스</h2>
                    <h1 className="text-xl font-medium text-gray-800">당신 가까이에 백구</h1>
                </div>

                {/* Github Login Button */}
                <Button variant="outline-gray" className="w-full">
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
                <div className="w-full space-y-4">
                    <div className="flex flex-col">
                        <InputGroup
                            placeholder="이메일"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            autoComplete="off"
                            className="rounded-b-none focus:z-10 relative"
                        />
                        <InputGroup
                            type="password"
                            placeholder="비밀번호"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            showPasswordToggle={false}
                            className="rounded-t-none -mt-px focus:z-10 relative"
                        />
                    </div>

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
                        className="!bg-[#C2BAB5] !text-white hover:!bg-[#AFA8A3] shadow-none"
                        onClick={handleLogin}
                    >
                        로그인
                    </Button>

                    {/* 하단 링크 (회원가입, 비밀번호 찾기) */}
                    <div className="w-full flex items-center justify-between text-xs text-[#A5A5A5] pt-2">
                        <Link to="/signup" className="hover:underline">회원가입</Link>
                        <Link to="/find-password" className="hover:underline">비밀번호 찾기</Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
