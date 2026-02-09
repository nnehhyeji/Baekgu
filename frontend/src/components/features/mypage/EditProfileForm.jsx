import React, { useState, useEffect, useRef } from 'react';
import { checkNickname, updateMyPage, updateProfileImage, deleteProfileImage } from '../../../api/userApi';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../../store/useAuthStore';
import useModalStore from '../../../store/useModalStore';
import { Lock, Bell, Shield, ChevronRight, LogOut, Camera, Loader2, User, Mail, Smartphone, MapPin, Eye, EyeOff, Github } from 'lucide-react';

const EditProfileForm = ({ initialData, activeTab }) => {
    const navigate = useNavigate();
    const { login, token, user, logout } = useAuthStore();
    const { openConfirm } = useModalStore();
    const fileInputRef = useRef(null);
    const [isUpdating, setIsUpdating] = useState(false);

    // Profile Form State
    const [formData, setFormData] = useState({
        nickname: '',
        affiliation: '', // team
        intro: '',       // description
        email: '',
        password: '',
        gitUrl: '',
        phone: ''        // phoneNumber
    });

    const [isNicknameChecked, setIsNicknameChecked] = useState(true);
    const [originalNickname, setOriginalNickname] = useState('');
    const [imageError, setImageError] = useState(false);

    // Password Form State
    const [passwordForm, setPasswordForm] = useState({ new: '', confirm: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    useEffect(() => {
        if (initialData) {
            setFormData({
                nickname: initialData.nickname || '',
                affiliation: initialData.team || '',
                intro: initialData.description || '',
                email: initialData.email || '',
                password: '',
                gitUrl: initialData.githubUrl || '',
                phone: initialData.phoneNumber || ''
            });
            setOriginalNickname(initialData.nickname || '');
        }
    }, [initialData]);

    // --- Handlers ---

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (name === 'nickname') {
            setIsNicknameChecked(value === originalNickname);
        }
    };

    const handleNicknameCheck = async () => {
        if (!formData.nickname) return toast.error("닉네임을 입력해주세요.");
        if (formData.nickname === originalNickname) return toast.info("현재 사용 중인 닉네임입니다.");

        try {
            const response = await checkNickname(formData.nickname);
            const isAvailable = response.data?.data?.isAvailable;
            if (isAvailable) {
                toast.success("사용 가능한 닉네임입니다.");
                setIsNicknameChecked(true);
            } else {
                toast.error("이미 사용 중인 닉네임입니다.");
                setIsNicknameChecked(false);
            }
        } catch (error) {
            console.error("닉네임 체크 오류:", error);
            toast.error("중복 확인에 실패했습니다.");
        }
    };

    const handleFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUpdating(true);
        try {
            const newImageUrl = await updateProfileImage(file);
            // Update Auth Store
            if (token) {
                const newUserInfo = { ...user, profileImage: newImageUrl };
                login(newUserInfo, token);
            }
            toast.success("프로필 이미지가 변경되었습니다.");
        } catch (error) {
            console.error("이미지 변경 실패:", error);
            toast.error("이미지 변경에 실패했습니다.");
        } finally {
            setIsUpdating(false);
        }
    };

    const handleDeleteImage = async () => {
        openConfirm({
            title: "사진 삭제",
            message: "프로필 사진을 삭제하시겠습니까? 기본 이미지로 변경됩니다.",
            onConfirm: async () => {
                setIsUpdating(true);
                try {
                    await deleteProfileImage();
                    // Update Auth Store (Assume null or default returned, or just clear it)
                    // The API delete usually resets to default. Ideally we should fetch UserInfo again.
                    // For now, let's manually update assuming it clears.
                    if (token) {
                        const newUserInfo = { ...user, profileImage: null };
                        login(newUserInfo, token);
                    }
                    toast.success("프로필 사진이 삭제되었습니다.");
                } catch (error) {
                    console.error("이미지 삭제 실패:", error);
                    toast.error("이미지 삭제에 실패했습니다.");
                } finally {
                    setIsUpdating(false);
                }
            }
        });
    };

    const handleSaveProfile = async () => {
        if (!isNicknameChecked) return toast.warn("닉네임 중복 확인을 해주세요.");

        setIsUpdating(true);
        try {
            const updateData = {
                nickname: formData.nickname,
                team: formData.affiliation,
                description: formData.intro,
                phoneNumber: formData.phone,
            };

            const updatedResponse = await updateMyPage(updateData);
            if (token) {
                const newUserInfo = { ...user, ...updatedResponse };
                login(newUserInfo, token);
            }
            toast.success("프로필 정보가 저장되었습니다.");
        } catch (error) {
            console.error("정보 수정 실패:", error);
            toast.error(error.response?.data?.message || "정보 수정에 실패했습니다.");
        } finally {
            setIsUpdating(false);
        }
    };

    const handleChangePassword = async () => {
        if (!passwordForm.new) return toast.warn('새 비밀번호를 입력해주세요.');
        if (passwordForm.new.length < 8) return toast.warn('새 비밀번호는 8자 이상이어야 합니다.');
        if (passwordForm.new !== passwordForm.confirm) return toast.warn('새 비밀번호가 일치하지 않습니다.');

        setIsUpdating(true);
        try {
            // Note: Assuming API accepts password update without old password validation or handles it internally if supported.
            await updateMyPage({ password: passwordForm.new });
            toast.success('비밀번호가 변경되었습니다. 다시 로그인해주세요.');
            logout();
            navigate('/auth/login');
        } catch (error) {
            console.error("비밀번호 변경 실패:", error);
            toast.error("비밀번호 변경에 실패했습니다.");
        } finally {
            setIsUpdating(false);
            setPasswordForm({ new: '', confirm: '' });
        }
    };

    const handleWithdraw = async () => {
        openConfirm({
            title: "회원 탈퇴",
            message: "정말로 탈퇴하시겠습니까? 이 작업은 되돌릴 수 없습니다.",
            onConfirm: async () => {
                toast.info("회원 탈퇴 기능은 아직 지원되지 않습니다.");
                // Implement API call if available
            }
        });
    };

    // Helper for Initials Avatar
    const getInitials = (name) => name ? name.charAt(0).toUpperCase() : 'U';
    const getPastelColor = (str) => {
        if (!str) return '#A3B18A';
        let hash = 0;
        for (let i = 0; i < str.length; i++) { hash = str.charCodeAt(i) + ((hash << 5) - hash); }
        return `hsl(${Math.abs(hash) % 360}, 70%, 80%)`;
    };

    // --- Render ---

    return (
        <div className="font-sans text-gray-900">
            {/* ACCOUNT TAB */}
            {activeTab === 'account' && (
                <div className="bg-white rounded-2xl p-8 shadow-none animate-in fade-in slide-in-from-bottom-2 duration-300 min-h-[600px]">
                    <h2 className="text-xl font-bold text-gray-900 mb-8">프로필 정보</h2>

                    {/* Profile Image */}
                    <div className="flex flex-col items-center mb-10">
                        <div
                            className="relative group cursor-pointer"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            {user?.profileImage && !imageError ? (
                                <img
                                    src={user.profileImage}
                                    alt="Profile"
                                    className="w-32 h-32 rounded-full object-cover border-4 border-white group-hover:border-[#9FAA7C] transition-all shadow-lg"
                                    onError={() => setImageError(true)}
                                />
                            ) : (
                                <div
                                    className="w-32 h-32 rounded-full flex items-center justify-center text-white text-5xl font-bold shadow-lg border-4 border-white group-hover:border-[#9FAA7C] transition-all"
                                    style={{ backgroundColor: getPastelColor(formData.nickname) }}
                                >
                                    {getInitials(formData.nickname)}
                                </div>
                            )}
                            <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <Camera className="w-8 h-8 text-white" />
                            </div>
                        </div>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            accept="image/*"
                            className="hidden"
                        />

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="px-5 py-2.5 bg-white border border-[#C7C7C7] rounded-full text-sm font-bold text-gray-700 hover:bg-gray-50 transition-all"
                            >
                                사진 변경
                            </button>
                            <button
                                onClick={handleDeleteImage}
                                className="px-5 py-2.5 bg-white border border-[#C7C7C7] rounded-full text-sm font-bold text-gray-500 hover:bg-gray-50 hover:border-gray-400 transition-all shadow-sm"
                            >
                                기본이미지
                            </button>
                        </div>
                        <p className="text-[11px] text-gray-400 mt-2 font-normal">
                            * 프로필 이미지를 클릭해서 변경할 수도 있어요.
                        </p>
                    </div>

                    {/* Fields */}
                    <div className="space-y-6">
                        {/* Nickname with Asterisk */}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">
                                닉네임 <span className="text-orange-500">*</span>
                            </label>
                            <div className="relative">
                                {/* <span className="absolute left-4 top-3.5 text-gray-500 font-bold">@</span> */}
                                <input
                                    name="nickname"
                                    value={formData.nickname}
                                    onChange={handleChange}
                                    type="text"
                                    maxLength={8}
                                    placeholder="익명의백구"
                                    className="w-full px-4 py-3.5 bg-white border border-[#C7C7C7] rounded-none focus:border-[#9FAA7C] focus:outline-none transition-all font-medium text-gray-800 placeholder-gray-400"
                                />
                                <button
                                    onClick={handleNicknameCheck}
                                    className={`absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1.5 text-xs font-bold rounded-full transition-colors ${isNicknameChecked
                                        ? 'bg-[#9FAA7C] text-white'
                                        : 'bg-[#9FAA7C] text-white hover:bg-[#8F996F]'
                                        }`}
                                >
                                    {isNicknameChecked ? '사용 가능' : '중복 확인'}
                                </button>
                            </div>
                            <p className="text-[11px] text-gray-500 mt-1.5 ml-1">* 영문, 숫자, 한글 8자 이내</p>
                        </div>

                        {/* Email (Readonly) */}
                        <div className="opacity-80">
                            <label className="block text-sm font-bold text-gray-700 mb-2">이메일</label>
                            <div className="relative">
                                <input
                                    value={formData.email}
                                    disabled
                                    className="w-full px-4 py-3.5 bg-gray-100 border border-[#C7C7C7] rounded-none cursor-not-allowed text-gray-500 font-medium"
                                />
                            </div>
                        </div>

                        {/* GitHub (Readonly) */}
                        <div className="opacity-80">
                            <label className="block text-sm font-bold text-gray-700 mb-2">GitHub 연동</label>
                            <div className="relative">
                                <input
                                    value={user?.githubUrl || "연동되지 않음"}
                                    disabled
                                    className="w-full px-4 py-3.5 bg-gray-100 border border-[#C7C7C7] rounded-none cursor-not-allowed text-gray-500 font-medium"
                                />
                            </div>
                        </div>

                        {/* Affiliation (Team) */}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">소속</label>
                            <div className="relative">
                                <input
                                    name="affiliation"
                                    value={formData.affiliation}
                                    onChange={handleChange}
                                    placeholder="소속을 입력하세요"
                                    className="w-full px-4 py-3.5 bg-white border border-[#C7C7C7] rounded-none focus:border-[#9FAA7C] focus:outline-none transition-all text-sm text-gray-800 placeholder-gray-400"
                                />
                            </div>
                        </div>

                        {/* Phone */}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">휴대폰 번호</label>
                            <div className="relative">
                                <input
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    placeholder="휴대폰 번호를 입력하세요"
                                    className="w-full px-4 py-3.5 bg-white border border-[#C7C7C7] rounded-none focus:border-[#9FAA7C] focus:outline-none transition-all text-sm text-gray-800 placeholder-gray-400"
                                />
                            </div>
                        </div>

                        {/* Bio */}
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">자기소개</label>
                            <textarea
                                name="intro"
                                value={formData.intro}
                                onChange={handleChange}
                                placeholder="나를 한 줄로 표현해보세요"
                                className="w-full px-4 py-3.5 bg-white border border-[#C7C7C7] rounded-none focus:border-[#9FAA7C] focus:outline-none resize-none h-32 text-sm text-gray-800 placeholder-gray-400 leading-relaxed"
                            ></textarea>
                        </div>

                        {/* Save Button */}
                        <button
                            onClick={handleSaveProfile}
                            disabled={isUpdating}
                            className="w-full bg-[#1A1A1A] text-white py-4 rounded-full font-bold mt-6 hover:bg-black active:scale-[0.98] transition-all disabled:opacity-50 flex justify-center items-center gap-2 shadow-lg"
                        >
                            {isUpdating && <Loader2 className="animate-spin w-5 h-5" />}
                            변경사항 저장
                        </button>
                    </div>
                </div>
            )}

            {/* PASSWORD TAB (Renamed from Privacy) */}
            {activeTab === 'password' && (
                <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 p-8 min-h-[600px] bg-white rounded-2xl">
                    <div className="bg-white rounded-2xl p-0 shadow-none border-none">
                        <h2 className="text-xl font-bold text-gray-900 mb-8">비밀번호 변경</h2>

                        {/* Social Login Notice */}
                        {user?.socialType && (
                            <div className="mb-8 p-4 bg-gray-100 rounded-none border border-[#C7C7C7] text-sm text-gray-700 flex items-center gap-3">
                                <Shield className="w-5 h-5 text-gray-500" />
                                <span>소셜 로그인 계정은 비밀번호를 변경할 수 없습니다.</span>
                            </div>
                        )}

                        <div className={`space-y-6 ${user?.socialType ? 'opacity-30 pointer-events-none' : ''}`}>
                            <p className="text-sm text-gray-500 mb-4">
                                * 영문, 숫자, 특수문자를 포함한 8자 이상의 비밀번호를 사용하세요.
                            </p>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">새 비밀번호</label>
                                <div className="relative">
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        placeholder="새로운 비밀번호를 입력해주세요"
                                        value={passwordForm.new}
                                        onChange={e => setPasswordForm({ ...passwordForm, new: e.target.value })}
                                        className="w-full px-4 py-3.5 bg-white border border-[#C7C7C7] rounded-none focus:border-[#9FAA7C] focus:outline-none transition-all pr-12 text-sm text-gray-800 placeholder-gray-400"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                    >
                                        {showPassword ? <Eye size={20} /> : <EyeOff size={20} />}
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">새 비밀번호 확인</label>
                                <div className="relative">
                                    <input
                                        type={showConfirmPassword ? "text" : "password"}
                                        placeholder="비밀번호 확인해주세요"
                                        value={passwordForm.confirm}
                                        onChange={e => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
                                        className="w-full px-4 py-3.5 bg-white border border-[#C7C7C7] rounded-none focus:border-[#9FAA7C] focus:outline-none transition-all pr-12 text-sm text-gray-800 placeholder-gray-400"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                    >
                                        {showConfirmPassword ? <Eye size={20} /> : <EyeOff size={20} />}
                                    </button>
                                </div>
                            </div>
                            <button
                                onClick={handleChangePassword}
                                disabled={isUpdating || user?.socialType}
                                className="w-full bg-[#1A1A1A] text-white py-4 rounded-full font-bold hover:bg-black transition-all disabled:opacity-50 mt-4 shadow-lg"
                            >
                                비밀번호 변경하기
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EditProfileForm;
