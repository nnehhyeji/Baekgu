import React, { useState } from 'react';
import SignupSelection from '../components/features/signup/SignupSelection';
import EmailVerification from '../components/features/signup/EmailVerification';
import UserInfoForm from '../components/features/signup/UserInfoForm';

import useAuthStore from '../store/useAuthStore';

const Signup = () => {
    // 회원가입 페이지 진입 시, 로그인 상태(토큰 등)가 남아있다면 정리해서 API 호출 시 401 오류 방지
    React.useEffect(() => {
        useAuthStore.getState().logout();
    }, []);


    const [step, setStep] = useState('selection'); // selection, verification, userInfo
    const [verifiedEmail, setVerifiedEmail] = useState(''); // 인증 완료된 이메일 저장

    const handleVerificationSuccess = (email) => {
        setVerifiedEmail(email);
        setStep('userInfo');
    };

    return (
        <div className="w-full min-h-[calc(100vh-64px)] flex items-center justify-center bg-white px-4 py-10">
            {step === 'selection' && <SignupSelection onEmailClick={() => setStep('verification')} />}
            {step === 'verification' && <EmailVerification onNext={handleVerificationSuccess} />}
            {step === 'userInfo' && <UserInfoForm email={verifiedEmail} />}
        </div>
    );
};

export default Signup;
