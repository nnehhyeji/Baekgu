import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import InputGroup from '../../common/InputGroup';
import Button from '../../common/Button';
import { Link } from 'react-router-dom';
import { checkEmail, sendEmailCode, verifyEmailCode } from '../../../api/userApi';

const EmailVerification = ({ onNext }) => {
    const [email, setEmail] = useState('');
    const [verificationCode, setVerificationCode] = useState('');

    // 상태 관리 (Status States)
    const [emailStatus, setEmailStatus] = useState('idle'); // 상태: idle, checking, available, duplicate
    const [isCodeSent, setIsCodeSent] = useState(false);
    const [timer, setTimer] = useState(300); // 5분 (초 단위)

    // 타이머 로직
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

    // 핸들러 함수들
    const handleDuplicateCheck = async () => {
        // 백엔드 규격 정규식
        const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,6}$/;

        if (!email) {
            toast.warning("이메일을 입력해주세요.");
            return;
        }
        if (!emailRegex.test(email)) {
            setEmailStatus('invalid');
            return;
        }

        try {
            // 이메일 중복 확인 API 호출
            const response = await checkEmail(email);
            const isAvailable = response.data.data.isAvailable;

            if (isAvailable) {
                setEmailStatus('available');
                toast.success("사용 가능한 이메일입니다.");
            } else {
                setEmailStatus('duplicate');
                toast.error("이미 존재하는 이메일입니다.");
            }
        } catch (error) {
            toast.error("이메일 확인 중 오류가 발생했습니다.");
            setEmailStatus('idle');
        }
    };

    // 가상 서버 상태 (Mock Server State) -> 제거됨 (API 사용)


    const handleSendCode = async () => {
        if (emailStatus !== 'available') {
            toast.warning("이메일 중복 확인을 해주세요.");
            return;
        }

        try {
            await toast.promise(
                sendEmailCode(email),
                {
                    pending: '인증코드를 발송 중입니다.',
                    success: `인증코드가 전송되었습니다.`,
                    error: '인증코드 전송에 실패했습니다. 다시 시도해주세요.'
                }
            );
            setIsCodeSent(true);
            setTimer(300); // 타이머 초기화
        } catch (error) {
            // 에러 핸들링
        }
    };

    const handleResend = async () => {
        try {
            await toast.promise(
                sendEmailCode(email),
                {
                    pending: '인증코드를 재발송 중입니다.',
                    success: `인증코드가 전송되었습니다.`,
                    error: '인증코드 재전송에 실패했습니다. 다시 시도해주세요.'
                }
            );
            setTimer(300); // 타이머 초기화
            setVerificationCode(''); // 입력창 초기화
        } catch (error) {
            // 에러 핸들링
        }
    };

    const handleVerify = async () => {
        try {
            await verifyEmailCode(email, verificationCode);
            toast.success("이메일 인증이 완료되었습니다.");
            onNext(email); // 성공 시 부모에게 이메일 전달하며 다음 단계 이동
        } catch (error) {
            const errorMessage = error.response?.data?.message || "인증번호가 올바르지 않습니다. 다시 확인해주세요.";
            toast.error(errorMessage);
        }
    };

    const handleResetEmail = () => {
        setIsCodeSent(false);
        setVerificationCode('');
        setTimer(300);
    };

    return (
        <div className="flex flex-col items-center justify-center w-full max-w-[600px] gap-8">
            {/* 메시지 박스 - 코드 전송 후에만 노출 */}
            {isCodeSent && (
                <div className="w-full bg-[#C2BAB5]/[0.08] border-l-4 border-[#C2BAB5] p-6 text-center">
                    <h3 className="text-gray-800 font-bold text-lg mb-1">이메일을 확인해주세요</h3>
                    <p className="text-[#A5A5A5] text-sm">
                        <span className="font-medium text-gray-700">{email}</span>으로 인증코드를 전송했습니다.<br />
                        아래에 코드를 입력해주세요.
                    </p>
                </div>
            )}

            {/* 입력 폼 영역 */}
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
                    // 안내 메시지 로직
                    errorMessage={
                        emailStatus === 'duplicate' ? "이미 존재하는 이메일입니다." :
                            emailStatus === 'invalid' ? "올바른 이메일 형식이 아닙니다." : ""
                    }
                    helperText={
                        emailStatus === 'available' && !isCodeSent
                            ? <span className="text-blue-500">사용 가능한 이메일입니다.</span>
                            : (!isCodeSent && "* 이메일 중복 확인 후 인증코드를 전송할 수 있습니다.")
                    }
                    readOnly={isCodeSent} // 코드 전송 후 이메일 수정 불가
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
                    // 전송 버튼 로직
                    buttonText={isCodeSent ? "재전송" : "인증코드 보내기"}
                    onButtonClick={isCodeSent ? handleResend : handleSendCode}
                    // 재전송 안내 텍스트
                    helperText={isCodeSent && (
                        <span className="flex items-center gap-1">
                            이메일을 잘못 입력하셨나요?
                            <button onClick={handleResetEmail} className="text-blue-500 hover:underline">다시 작성하기</button>
                        </span>
                    )}
                    readOnly={!isCodeSent}
                />
            </div>

            {/* 버튼 영역 */}
            <div className="w-full space-y-3 mt-4">
                <Button
                    variant="primary"
                    onClick={handleVerify}
                    disabled={!isCodeSent || verificationCode.length < 6} // 코드 전송 전이거나 입력 미완료 시 비활성화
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

            {/* 로그인 링크 */}
            <div className="flex items-center gap-1 text-xs text-[#A5A5A5] justify-center">
                <span>이미 계정이 있으신가요?</span>
                <Link to="/login" className="text-[#9FAA7C] hover:underline font-medium cursor-pointer">로그인</Link>
            </div>
        </div>
    );
};

export default EmailVerification;
