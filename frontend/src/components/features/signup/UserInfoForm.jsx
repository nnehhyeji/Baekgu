import React, { useState, useEffect } from 'react';
import InputGroup from '../../common/InputGroup';
import StackedInputGroup from '../../common/StackedInputGroup';
import Button from '../../common/Button';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { checkNickname, signup } from '../../../api/userApi';

const UserInfoForm = ({ email, onNext }) => { // email props 추가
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

    const [nicknameStatus, setNicknameStatus] = useState('idle'); // 상태: idle, available, duplicate, invalid

    // 유효성 검사 (Regex)
    // 백엔드 규격에 맞는 정규식
    const nicknameRegex = /^[가-힣a-zA-Z0-9]{2,10}$/;
    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&])[A-Za-z\d@$!%*#?&]{8,20}$/;

    // Handlers
    // Handlers
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));

        // 닉네임이 변경되면 중복 확인 상태 초기화 (다시 확인해야 함)
        if (name === 'nickname') {
            setNicknameStatus('idle');
        }
    };

    const handleNicknameCheck = async () => {
        if (!nicknameRegex.test(formData.nickname)) {
            setNicknameStatus('invalid');
            return;
        }

        try {
            const response = await checkNickname(formData.nickname);
            const isAvailable = response.data.data.isAvailable;

            if (isAvailable) {
                setNicknameStatus('available');
            } else {
                setNicknameStatus('duplicate');
            }
        } catch (error) {
            console.error("Nickname check failed:", error);
            // 에러가 발생한 경우 (4xx, 5xx) - 중복 상태가 아님
            // 404 등 경로 에러일 수 있으므로 사용자에게 알림
            toast.error("중복 확인 중 문제가 발생했습니다.");
            setNicknameStatus('idle'); // 상태 초기화
        }
    };

    // 실시간 비밀번호 유효성 검사
    useEffect(() => {
        // 비밀번호 형식 검사
        if (formData.password && !passwordRegex.test(formData.password)) {
            setErrors(prev => ({ ...prev, password: '영문, 숫자, 특수문자 포함 8자 이상 20자 이하를 사용해 주세요.' }));
        } else {
            setErrors(prev => ({ ...prev, password: '' }));
        }

        // 비밀번호 일치 확인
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
            {/* 메시지 박스 */}
            <div className="w-full bg-[#C2BAB5]/[0.08] border-l-4 border-[#C2BAB5] p-6 text-center">
                <h3 className="text-gray-800 font-bold text-lg mb-1">백구의 친구가 되어주셔서 감사합니다.</h3>
                <p className="text-[#A5A5A5] text-sm">** We are friends ! **</p>
            </div>

            {/* Form Fields */}
            <div className="w-full space-y-8">
                {/* 사용자 정보 섹션 */}
                {/* 사용자 정보 섹션 */}
                <div>
                    <h4 className="text-sm font-bold text-gray-800 mb-2">사용자 정보 <span className="text-blue-500">•</span></h4>

                    <StackedInputGroup>
                        <InputGroup
                            placeholder="team@naver.com"
                            readOnly
                            value={email} // Verified email from prop
                            inlineLabel="이메일"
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
                            className={`${nicknameStatus === 'invalid' || nicknameStatus === 'duplicate' ? 'z-10' : ''}`}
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
                    </StackedInputGroup>
                </div>

                {/* 비밀번호 섹션 */}
                <div>
                    <h4 className="text-sm font-bold text-gray-800 mb-2">
                        비밀번호 <span className="text-blue-500 mr-2">•</span>
                        <span className={`text-[10px] font-normal ${errors.password ? 'text-red-400' : 'text-[#A5A5A5]'}`}>
                            영문, 숫자, 특수문자 포함 8자 이상 20자 이하를 사용해 주세요.
                        </span>
                    </h4>

                    <StackedInputGroup>
                        <InputGroup
                            type="password"
                            placeholder="비밀번호"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            inlineLabel="비밀번호"
                            className={`${errors.password ? 'z-10' : ''}`}
                            errorMessage={!!errors.password}
                        />
                        <InputGroup
                            type="password"
                            placeholder="비밀번호 확인"
                            name="confirmPassword"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            inlineLabel="비밀번호 확인"
                            className={`${errors.confirmPassword ? 'z-10' : ''}`}
                            errorMessage={errors.confirmPassword}
                            helperText={errors.confirmPassword && "비밀번호가 일치하지 않습니다."}
                        />
                    </StackedInputGroup>
                </div>
            </div>

            {/* 버튼 영역 */}
            <div className="w-full mt-4">
                <Button
                    variant="primary"
                    className={!isFormValid
                        ? "!bg-white !border !border-[#C2BAB5] !text-[#C2BAB5] hover:!bg-white cursor-not-allowed shadow-none"
                        : ""}
                    disabled={!isFormValid}
                    onClick={async () => {
                        try {
                            // DTO: SignupRequestDto { email, password, nickname }
                            await signup({
                                email: email, // props로 전달받은 이메일 사용
                                nickname: formData.nickname,
                                password: formData.password
                            });

                            toast.success("가입이 완료되었습니다!", {
                                position: "top-center",
                                autoClose: 1500, // 토스트 유지 시간
                                onClose: () => navigate('/login'), // 토스트 닫히면 이동
                                closeOnClick: true,
                            });
                        } catch (error) {
                            console.error("Signup failed:", error);
                            const errorMessage = error.response?.data?.message || "회원가입에 실패했습니다. 다시 시도해주세요.";
                            toast.error(errorMessage);
                        }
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
