import React, { useState } from 'react';
import SignupSelection from '../components/features/signup/SignupSelection';
import EmailVerification from '../components/features/signup/EmailVerification';
import UserInfoForm from '../components/features/signup/UserInfoForm';

const Signup = () => {
    const [step, setStep] = useState('selection'); // selection, verification, userInfo

    return (
        <div className="w-full min-h-[calc(100vh-64px)] flex items-center justify-center bg-white px-4 py-10">
            {step === 'selection' && <SignupSelection onEmailClick={() => setStep('verification')} />}
            {step === 'verification' && <EmailVerification onNext={() => setStep('userInfo')} />}
            {step === 'userInfo' && <UserInfoForm />}
        </div>
    );
};

export default Signup;
