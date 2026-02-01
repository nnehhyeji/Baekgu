import React, { useState, useEffect } from 'react';
import { checkNickname, updateMyPage } from '../../../api/userApi';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../../store/useAuthStore';

const EditProfileForm = ({ initialData }) => {
    const navigate = useNavigate();
    const { login, token, user } = useAuthStore();

    // 입력 상태 관리
    const [formData, setFormData] = useState({
        nickname: '',
        affiliation: '', // API DTO: team
        intro: '',       // API DTO: description
        email: '',
        password: '',
        gitUrl: '',
        phone: ''        // API DTO: phoneNumber
    });

    // 비밀번호 수정 모드
    const [isPasswordEditable, setIsPasswordEditable] = useState(false);
    // 닉네임 중복 확인 여부
    const [isNicknameChecked, setIsNicknameChecked] = useState(true); // 초기값은 본인 닉네임이므로 true
    const [originalNickname, setOriginalNickname] = useState('');

    useEffect(() => {
        if (initialData) {
            setFormData({
                nickname: initialData.nickname || '',
                affiliation: initialData.team || '',
                intro: initialData.description || '',
                email: initialData.email || '',
                password: '', // 비밀번호는 보안상 표시 안 함
                gitUrl: initialData.githubUrl || '',
                phone: initialData.phoneNumber || ''
            });
            setOriginalNickname(initialData.nickname || '');
        }
    }, [initialData]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));

        if (name === 'nickname') {
            setIsNicknameChecked(value === originalNickname);
        }
    };

    const handleNicknameCheck = async () => {
        if (!formData.nickname) {
            toast.error("닉네임을 입력해주세요.");
            return;
        }
        if (formData.nickname === originalNickname) {
            toast.info("현재 사용 중인 닉네임입니다.");
            setIsNicknameChecked(true);
            return;
        }

        try {
            const response = await checkNickname(formData.nickname);
            // 백엔드: SuccessResponse { message, data: CheckDuplicateNicknameResponseDto { isAvailable } }
            // userApi.js의 checkNickname은 response 객체 자체를 반환함.

            const isAvailable = response.data?.data?.isAvailable;

            if (isAvailable) {
                toast.success("사용 가능한 닉네임입니다.");
                setIsNicknameChecked(true);
            } else {
                toast.error("이미 사용 중인 닉네임입니다.");
                setIsNicknameChecked(false);
            }
        } catch (error) {
            console.error("닉네임 중복 확인 실패", error);
            toast.error("중복 확인에 실패했습니다.");
            setIsNicknameChecked(false);
        }
    };

    const handleSubmit = async () => {
        if (!isNicknameChecked) {
            toast.warn("닉네임 중복 확인을 해주세요.");
            return;
        }

        try {
            // DTO 매핑
            const updateData = {
                nickname: formData.nickname,
                team: formData.affiliation,
                description: formData.intro,
                phoneNumber: formData.phone,
                // 비밀번호가 수정 모드이고 값이 있을 때만 전송
                password: isPasswordEditable && formData.password ? formData.password : null
            };

            // 비밀번호가 null이거나 비어있으면 아예 필드에서 제거 (RESTful 관례)
            if (!updateData.password) {
                delete updateData.password;
            }

            // 1. 정보 수정 요청 (응답으로 수정된 정보 받기)
            const updatedResponse = await updateMyPage(updateData);

            // [검증] 응답이 제대로 왔는지 확인
            if (!updatedResponse) {
                throw new Error("서버로부터 응답을 받지 못했습니다.");
            }

            // 2. 스토어 업데이트
            if (token) {
                // 기존 유저 정보와 수정된 정보를 병합하여 저장 (안전한 업데이트)
                // 응답 객체(Updated DTO)와 기존 User 객체를 병합하여 최신 상태 유지
                const newUserInfo = { ...user, ...updatedResponse };
                login(newUserInfo, token);
            }

            toast.success("회원 정보가 수정되었습니다.");

            // 수정 후 마이페이지 메인이나 리로드
            navigate('/mypage');

        } catch (error) {
            console.error("정보 수정 실패:", error);
            // 에러 메시지 구체화
            const errorMsg = error.response?.data?.message || "정보 수정에 실패했습니다.";
            toast.error(errorMsg);
        }
    };

    return (
        <div className="w-full bg-white p-4">
            {/* 기본 정보 섹션 */}
            <div className="mb-12 border border-gray-100 rounded-lg p-8 shadow-sm">
                <h2 className="text-2xl font-bold text-gray-900 mb-8">기본 정보</h2>

                <div className="space-y-6">
                    {/* 닉네임 */}
                    <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-8">
                        <label className="w-32 text-gray-500 font-medium">닉네임 <span className="text-orange-400">*</span></label>
                        <div className="flex-1 flex gap-2">
                            <div className="relative w-full">
                                <input
                                    type="text"
                                    name="nickname"
                                    value={formData.nickname}
                                    onChange={handleChange}
                                    className="w-full border border-gray-300 rounded px-4 py-3 focus:outline-none focus:border-gray-500 text-gray-700 font-bold"
                                />
                                <button
                                    onClick={handleNicknameCheck}
                                    className={`absolute right-2 top-1/2 transform -translate-y-1/2 text-white text-xs px-3 py-1.5 rounded-full transition-colors ${isNicknameChecked ? 'bg-green-500 hover:bg-green-600' : 'bg-[#A3B18A] hover:bg-[#8F9E75]'}`}
                                >
                                    {isNicknameChecked ? '확인 완료' : '중복 확인'}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* 소속 */}
                    <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-8">
                        <label className="w-32 text-gray-500 font-medium">소속 <span className="text-orange-400">*</span></label>
                        <input
                            type="text"
                            name="affiliation"
                            value={formData.affiliation}
                            onChange={handleChange}
                            className="flex-1 border border-gray-300 rounded px-4 py-3 focus:outline-none focus:border-gray-500 text-gray-600"
                        />
                    </div>

                    {/* 소개 */}
                    <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-8">
                        <label className="w-32 text-gray-500 font-medium">소개 <span className="text-orange-400">*</span></label>
                        <input
                            type="text"
                            name="intro"
                            value={formData.intro}
                            onChange={handleChange}
                            className="flex-1 border border-gray-300 rounded px-4 py-3 focus:outline-none focus:border-gray-500 text-gray-600"
                        />
                    </div>
                </div>
            </div>

            {/* 계정 관리 섹션 */}
            <div className="mb-12 border border-gray-100 rounded-lg p-8 shadow-sm">
                <div className="mb-8">
                    <h2 className="text-2xl font-bold text-gray-900 mb-1">계정 관리</h2>
                    <p className="text-sm text-gray-500">개인 정보 또는 계정 유형을 변경합니다.</p>
                </div>

                <div className="space-y-8">
                    <h3 className="font-bold text-lg text-gray-800">내 계정</h3>

                    <div className="space-y-6">
                        {/* 이메일 */}
                        <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-8">
                            <label className="w-32 text-gray-500 font-medium">이메일 <span className="text-orange-400">*</span></label>
                            <input
                                type="text"
                                value={formData.email}
                                readOnly
                                className="flex-1 border border-gray-300 rounded px-4 py-3 bg-gray-50 text-gray-500 underline decoration-gray-400 underline-offset-4 cursor-not-allowed"
                            />
                        </div>

                        {/* 비밀번호 */}
                        <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-8">
                            <label className="w-32 text-gray-500 font-medium">비밀번호 <span className="text-orange-400">*</span></label>
                            <div className="flex-1 flex gap-2 relative">
                                <input
                                    type="password"
                                    name="password"
                                    value={isPasswordEditable ? formData.password : "********"}
                                    onChange={handleChange}
                                    readOnly={!isPasswordEditable}
                                    className={`w-full border border-gray-300 rounded px-4 py-3 focus:outline-none text-gray-600 ${!isPasswordEditable ? 'bg-gray-50' : ''}`}
                                    placeholder={isPasswordEditable ? "새 비밀번호를 입력하세요" : ""}
                                />
                                <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center gap-2">
                                    <button
                                        onClick={() => {
                                            if (isPasswordEditable) {
                                                // 취소 시 초기화
                                                setFormData({ ...formData, password: '' });
                                            }
                                            setIsPasswordEditable(!isPasswordEditable);
                                        }}
                                        className="bg-gray-100 text-gray-600 text-xs px-3 py-1.5 rounded hover:bg-gray-200 transition-colors"
                                    >
                                        {isPasswordEditable ? '취소' : '변경'}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* git 연동 확인 */}
                        <div className="flex flex-col md:flex-row md:items-start gap-2 md:gap-8">
                            <label className="w-32 text-gray-500 font-medium pt-3">git 연동 확인 <span className="text-orange-400">*</span></label>
                            <div className="flex-1">
                                <input
                                    type="text"
                                    value={formData.gitUrl || ''}
                                    readOnly
                                    placeholder="연동된 GitHub 계정이 없습니다."
                                    className="w-full border border-gray-300 rounded px-4 py-3 bg-gray-100 text-gray-500 cursor-not-allowed"
                                />
                                <p className="mt-1 text-xs text-gray-400">
                                    * GitHub 주소는 소셜 계정 연동을 통해서만 변경할 수 있습니다.
                                </p>
                            </div>
                        </div>

                        {/* 휴대폰 번호 */}
                        <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-8">
                            <label className="w-32 text-gray-500 font-medium">휴대폰번호 <span className="text-orange-400">*</span></label>
                            <input
                                type="text"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                className="flex-1 border border-gray-300 rounded px-4 py-3 focus:outline-none focus:border-gray-500 text-gray-600"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* 하단 버튼 */}
            <div className="flex justify-center mt-12 mb-12">
                <button
                    onClick={handleSubmit}
                    className="bg-[#C8C2BC] text-white px-12 py-3 rounded-full hover:bg-[#B0AAA4] transition-colors flex items-center gap-2 font-medium"
                >
                    저장하기
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h13M12 5l7 7-7 7" /></svg>
                </button>
            </div>
        </div>
    );
};

export default EditProfileForm;
