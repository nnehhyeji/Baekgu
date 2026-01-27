import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import InputGroup from '../components/common/InputGroup';
import Button from '../components/common/Button';

const FindPassword = () => {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [isSent, setIsSent] = useState(false);

    const handleSend = () => {
        if (!email) {
            alert('이메일을 입력해주세요.');
            return;
        }

        // [Mock Logic] DB Check Simulation
        // For testing, let's assume only 'team@naver.com' is registered.
        // 모든 이메일을 허용하려면 이 조건을 변경하세요.
        const mockRegisteredEmail = 'team@naver.com';

        if (email !== mockRegisteredEmail) {
            alert('가입된 이메일이 없습니다.');
            return;
        }

        // Success Case
        setIsSent(true);
    };

    return (
        <div className="w-full flex flex-col items-center justify-center min-h-[calc(100vh-64px)] bg-white px-4 py-10">
            <div className="w-full max-w-[600px] flex flex-col items-center gap-8">

                {/* Header Section */}
                {isSent ? (
                    <div className="w-full bg-[#C2BAB5]/[0.08] border-l-4 border-[#C2BAB5] p-6 text-center mb-4">
                        <h2 className="text-xl font-bold text-gray-800 mb-1">비밀번호 찾기</h2>
                        <p className="text-sm text-gray-500">
                            <span className="font-bold">{email}</span>으로 임시 비밀번호를 전송했습니다.
                        </p>
                    </div>
                ) : (
                    <div className="w-full bg-[#C2BAB5]/[0.08] border-l-4 border-[#C2BAB5] p-6 text-center mb-4">
                        <h2 className="text-xl font-bold text-gray-800 mb-1">비밀번호 찾기</h2>
                        <p className="text-sm text-gray-500">
                            가입하신 이메일을 입력하시면 임시 비밀번호를 보내드립니다.
                        </p>
                    </div>
                )}

                {/* Form Section */}
                <div className="w-full space-y-6">
                    <div className="space-y-4">
                        <InputGroup
                            label="이메일"
                            placeholder="이메일을 입력해주세요"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            buttonText="임시 비밀번호 받기"
                            onButtonClick={handleSend}
                            buttonClassName="text-white bg-[#9FAA7C] hover:bg-[#8F996F]"
                        />

                        {/* Resend Link - Only visible after sending */}
                        {isSent && (
                            <div className="flex items-center gap-1 text-xs text-gray-500">
                                <span>임시 비밀번호를 받지 못하셨나요?</span>
                                <button
                                    onClick={handleSend}
                                    className="text-blue-500 hover:underline font-medium"
                                >
                                    재전송
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Login Button */}
                    <Button
                        variant="primary"
                        className="!bg-[#C2BAB5] !text-white hover:!bg-[#AFA8A3]"
                        onClick={() => navigate('/login')}
                    >
                        로그인
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default FindPassword;
