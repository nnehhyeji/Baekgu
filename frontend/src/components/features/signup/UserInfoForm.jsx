import React, { useState, useEffect } from 'react';
import InputGroup from '../../common/InputGroup';
import Button from '../../common/Button';
import { useNavigate } from 'react-router-dom';

const UserInfoForm = ({ onNext }) => { // onNext could be used for final submit
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        nickname: '',
        password: '',
        confirmPassword: ''
    });

    const [errors, setErrors] = useState({
        nickname: '',
        password: '',
        confirmPassword: ''
    });

    const [nicknameStatus, setNicknameStatus] = useState('idle'); // idle, available, duplicate, invalid

    // Validation Regex
    // Backend compliant regex
    const nicknameRegex = /^[가-힣a-zA-Z0-9]{2,10}$/;
    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&])[A-Za-z\d@$!%*#?&]{8,20}$/;

    // Handlers
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));

        // Reset specific errors on change
        if (name === 'nickname') setNicknameStatus('idle');
    };

    const handleNicknameCheck = () => {
        if (!nicknameRegex.test(formData.nickname)) {
            setNicknameStatus('invalid');
            return;
        }
        // 백엔드와 연결해야 함 
        // TODO: Replace with actual API call (e.g., axios.get('/api/check-nickname'))
        // 현재는 "baekgu" 만 중복된 것으로 시뮬레이션 중
        if (formData.nickname === 'baekgu') {
            setNicknameStatus('duplicate');
        } else {
            setNicknameStatus('available');
        }
    };

    // Real-time Password Validation
    useEffect(() => {
        // Password Format
        if (formData.password && !passwordRegex.test(formData.password)) {
            setErrors(prev => ({ ...prev, password: '영문, 숫자, 특수문자 포함 8자 이상 20자 이하를 사용해 주세요.' }));
        } else {
            setErrors(prev => ({ ...prev, password: '' }));
        }

        // Password Match
        if (formData.confirmPassword && formData.password !== formData.confirmPassword) {
            setErrors(prev => ({ ...prev, confirmPassword: '비밀번호가 일치하지 않습니다.' }));
        } else {
            setErrors(prev => ({ ...prev, confirmPassword: '' }));
        }
    }, [formData.password, formData.confirmPassword]);

    const isFormValid =
        nicknameStatus === 'available' &&
        !errors.password && formData.password &&
        !errors.confirmPassword && formData.confirmPassword;

    return (
        <div className="flex flex-col items-center justify-center w-full max-w-[600px] gap-8">
            {/* Message Box */}
            <div className="w-full bg-[#C2BAB5]/[0.08] border-l-4 border-[#C2BAB5] p-6 text-center">
                <h3 className="text-gray-800 font-bold text-lg mb-1">백구의 친구가 되어주셔서 감사합니다.</h3>
                <p className="text-[#A5A5A5] text-sm">** We are friends ! **</p>
            </div>

            {/* Form Fields */}
            <div className="w-full space-y-8">
                {/* User Info Section */}
                <div>
                    <h4 className="text-sm font-bold text-gray-800 mb-2">사용자 정보 <span className="text-blue-500">•</span></h4>

                    <div className="flex flex-col">
                        <InputGroup
                            placeholder="team@naver.com"
                            readOnly
                            value="team@naver.com"
                            inlineLabel="이메일"
                            className="rounded-b-none focus:z-10 relative"
                        />
                        <InputGroup
                            placeholder=""
                            name="nickname"
                            value={formData.nickname}
                            onChange={handleChange}
                            buttonText={nicknameStatus === 'available' ? "사용 가능" : "중복 확인"}
                            buttonClassName={nicknameStatus === 'available' ? "bg-transparent text-[#C2BAB5]" : ""}
                            onButtonClick={handleNicknameCheck}
                            inlineLabel="닉네임"
                            className={`rounded-t-none -mt-px focus:z-10 relative ${nicknameStatus === 'invalid' || nicknameStatus === 'duplicate' ? 'z-10' : ''}`}
                            errorMessage={
                                nicknameStatus === 'invalid' ? "한글, 영문, 숫자만 가능 (특수문자 금지), 2~10자" :
                                    nicknameStatus === 'duplicate' ? "이미 존재하는 닉네임입니다." : ""
                            }
                            helperText={
                                nicknameStatus === 'available'
                                    ? <span className="text-blue-400">사용 가능한 닉네임입니다.</span>
                                    : "한글, 영문, 숫자만 가능 (특수문자 금지), 2~10자"
                            }
                        />
                    </div>
                </div>

                {/* Password Section */}
                <div>
                    <h4 className="text-sm font-bold text-gray-800 mb-2">
                        비밀번호 <span className="text-blue-500 mr-2">•</span>
                        <span className={`text-[10px] font-normal ${errors.password ? 'text-red-400' : 'text-[#A5A5A5]'}`}>
                            영문, 숫자, 특수문자 포함 8자 이상 20자 이하를 사용해 주세요.
                        </span>
                    </h4>

                    <div className="flex flex-col">
                        <InputGroup
                            type="password"
                            placeholder="비밀번호"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            inlineLabel="비밀번호"
                            className={`rounded-b-none focus:z-10 relative ${errors.password ? 'z-10' : ''}`}
                            errorMessage={!!errors.password}
                        />
                        <InputGroup
                            type="password"
                            placeholder="비밀번호 확인"
                            name="confirmPassword"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            inlineLabel="비밀번호 확인"
                            className={`rounded-t-none -mt-px focus:z-10 relative ${errors.confirmPassword ? 'z-10' : ''}`}
                            errorMessage={errors.confirmPassword}
                            helperText={errors.confirmPassword && "비밀번호가 일치하지 않습니다."}
                        />
                    </div>
                </div>
            </div>

            {/* Buttons */}
            <div className="w-full mt-4">
                <Button
                    variant="primary"
                    className={!isFormValid
                        ? "!bg-white !border !border-[#C2BAB5] !text-[#C2BAB5] hover:!bg-white cursor-not-allowed shadow-none"
                        : ""}
                    disabled={!isFormValid}
                    onClick={() => {
                        alert("가입이 완료되었습니다!");
                        navigate('/login');
                    }}
                >
                    가입하기
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 ml-1">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                    </svg>
                </Button>
            </div>
        </div>
    );
};

export default UserInfoForm;
