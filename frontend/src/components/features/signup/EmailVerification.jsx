import React, { useState, useEffect } from 'react';
import InputGroup from '../../common/InputGroup';
import Button from '../../common/Button';
import { Link } from 'react-router-dom';

const EmailVerification = ({ onNext }) => {
    const [email, setEmail] = useState('');
    const [verificationCode, setVerificationCode] = useState('');

    // Status States
    const [emailStatus, setEmailStatus] = useState('idle'); // idle, checking, available, duplicate
    const [isCodeSent, setIsCodeSent] = useState(false);
    const [timer, setTimer] = useState(300); // 5 minutes in seconds

    // Timer Logic
    useEffect(() => {
        let interval;
        if (isCodeSent && timer > 0) {
            interval = setInterval(() => {
                setTimer((prev) => prev - 1);
            }, 1000);
        } else if (timer === 0) {
            clearInterval(interval);
        }
        return () => clearInterval(interval);
    }, [isCodeSent, timer]);

    const formatTime = (seconds) => {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
    };

    // Handlers
    const handleDuplicateCheck = () => {
        // Backend compliant regex
        const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,6}$/;

        if (!email) {
            alert("이메일을 입력해주세요.");
            return;
        }
        if (!emailRegex.test(email)) {
            setEmailStatus('invalid');
            return;
        }

        // 테스트 용도
        // Simulation: For demo purposes, let's say 'test@test.com' is duplicate
        if (email === 'test@test.com') {
            setEmailStatus('duplicate');
        } else {
            setEmailStatus('available');
        }
    };

    // Mock Server State
    const [mockServerCode, setMockServerCode] = useState('');

    const handleSendCode = () => {
        if (emailStatus !== 'available') {
            alert("이메일 중복 확인을 해주세요.");
            return;
        }
        setIsCodeSent(true);
        setTimer(300); // Reset timer
        const newCode = Math.floor(100000 + Math.random() * 900000).toString();
        setMockServerCode(newCode);
        alert(`[TEST] 인증코드가 ${email}로 전송되었습니다.\n인증코드: ${newCode}`);
    };

    const handleResend = () => {
        setTimer(300); // Reset timer
        setVerificationCode(''); // Clear input
        const newCode = Math.floor(100000 + Math.random() * 900000).toString();
        setMockServerCode(newCode);
        alert(`[TEST] 인증코드가 ${email}로 재전송되었습니다.\n새로운 인증코드: ${newCode}`);
    };

    const handleVerify = () => {
        if (verificationCode === mockServerCode) {
            onNext();
        } else {
            alert("인증번호가 올바르지 않습니다. 다시 확인해주세요.");
        }
    };

    const handleResetEmail = () => {
        setIsCodeSent(false);
        setVerificationCode('');
        setTimer(300);
    };

    return (
        <div className="flex flex-col items-center justify-center w-full max-w-[600px] gap-8">
            {/* Message Box - Only show after code is sent */}
            {isCodeSent && (
                <div className="w-full bg-[#C2BAB5]/[0.08] border-l-4 border-[#C2BAB5] p-6 text-center">
                    <h3 className="text-gray-800 font-bold text-lg mb-1">이메일을 확인해주세요</h3>
                    <p className="text-[#A5A5A5] text-sm">
                        <span className="font-medium text-gray-700">{email}</span>으로 인증코드를 전송했습니다.<br />
                        아래에 코드를 입력해주세요.
                    </p>
                </div>
            )}

            {/* Form Fields */}
            <div className="w-full space-y-6">
                <InputGroup
                    label="이메일"
                    required
                    placeholder="team@naver.com"
                    value={email}
                    onChange={(e) => {
                        setEmail(e.target.value);
                        if (emailStatus !== 'idle') setEmailStatus('idle');
                    }}
                    buttonText={emailStatus === 'available' ? "사용 가능" : "중복 확인"}
                    buttonClassName={emailStatus === 'available' ? "bg-transparent text-[#C2BAB5]" : ""}
                    onButtonClick={handleDuplicateCheck}
                    // Helper Text Logic
                    errorMessage={
                        emailStatus === 'duplicate' ? "이미 존재하는 이메일입니다." :
                            emailStatus === 'invalid' ? "올바른 이메일 형식이 아닙니다." : ""
                    }
                    helperText={
                        emailStatus === 'available' && !isCodeSent
                            ? <span className="text-blue-500">사용 가능한 이메일입니다.</span>
                            : (!isCodeSent && "* 이메일 중복 확인 후 인증코드를 전송할 수 있습니다.")
                    }
                    readOnly={isCodeSent} // Lock email after code sent
                />

                <InputGroup
                    label={
                        <div className="flex justify-start gap-2 w-full items-center">
                            <span>인증 코드 입력</span>
                            {isCodeSent && <span className="text-[#A5A5A5] font-normal text-xs">남은 시간: {formatTime(timer)}</span>}
                        </div>
                    }
                    required
                    placeholder=""
                    value={verificationCode}
                    onChange={(e) => {
                        const value = e.target.value;
                        if (value.length <= 6) {
                            setVerificationCode(value);
                        }
                    }}
                    // Send Code Button Logic
                    buttonText={isCodeSent ? "재전송" : "인증코드 보내기"}
                    onButtonClick={isCodeSent ? handleResend : handleSendCode}
                    // Helper Text for Resend
                    helperText={isCodeSent && (
                        <span className="flex items-center gap-1">
                            이메일을 잘못 입력하셨나요?
                            <button onClick={handleResetEmail} className="text-blue-500 hover:underline">다시 작성하기</button>
                        </span>
                    )}
                    readOnly={!isCodeSent}
                />
            </div>

            {/* Buttons */}
            <div className="w-full space-y-3 mt-4">
                <Button
                    variant="primary"
                    onClick={handleVerify}
                    disabled={!isCodeSent || verificationCode.length < 6} // Disable until code sent & entered
                    className={(!isCodeSent || verificationCode.length < 6)
                        ? "!bg-white !border !border-[#C2BAB5] !text-[#C2BAB5] hover:!bg-white cursor-not-allowed shadow-none"
                        : ""}
                >
                    다음
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 ml-1">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                    </svg>
                </Button>
            </div>

            {/* Login Link */}
            <div className="flex items-center gap-1 text-xs text-[#A5A5A5] justify-center">
                <span>이미 계정이 있으신가요?</span>
                <Link to="/login" className="text-[#9FAA7C] hover:underline font-medium cursor-pointer">로그인</Link>
            </div>
        </div>
    );
};

export default EmailVerification;
