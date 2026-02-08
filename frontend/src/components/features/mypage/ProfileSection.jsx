import React, { useRef, useState, useEffect } from 'react';
import { Mail, Github, MapPin, Calendar, Camera, RefreshCw, Image as ImageIcon } from 'lucide-react';
import { updateProfileImage } from '../../../api/userApi';
import { toast } from 'react-toastify';
import useModalStore from '../../../store/useModalStore';

const ProfileSection = ({ userData, onProfileUpdate }) => {
    const fileInputRef = useRef(null);
    const { openConfirm } = useModalStore();
    const [imageError, setImageError] = useState(false);
    const [showMenu, setShowMenu] = useState(false);
    const menuRef = useRef(null);

    const {
        nickname = '사용자',
        description = '한 줄 소개가 없습니다.',
        email = '-',
        githubUrl = '',
        createdAt,
        profileImage,
        team
    } = userData || {};

    // userData가 변경되면 에러 상태 초기화
    useEffect(() => {
        setImageError(false);
    }, [profileImage]);

    // 메뉴 외부 클릭 시 닫기
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setShowMenu(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // 닉네임 기반 파스텔 배경색 생성 (Canvas용)
    const getPastelColor = (str) => {
        if (!str) return '#A3B18A';
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = str.charCodeAt(i) + ((hash << 5) - hash);
        }
        const h = Math.abs(hash) % 360;
        return `hsl(${h}, 70%, 80%)`;
    };

    // 캔버스로 이니셜 아바타 생성
    const generateAvatarFile = (text) => {
        return new Promise((resolve) => {
            const canvas = document.createElement('canvas');
            canvas.width = 200;
            canvas.height = 200;
            const ctx = canvas.getContext('2d');

            // 배경
            ctx.fillStyle = getPastelColor(text);
            ctx.fillRect(0, 0, 200, 200);

            // 텍스트 (이니셜)
            ctx.fillStyle = "#FFFFFF";
            ctx.font = "bold 100px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(text.charAt(0).toUpperCase(), 100, 100);

            canvas.toBlob((blob) => {
                const file = new File([blob], "default_avatar.png", { type: "image/png" });
                resolve(file);
            }, 'image/png');
        });
    };

    const handleFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            await updateProfileImage(file);
            toast.success('프로필 이미지가 변경되었습니다.');
            if (onProfileUpdate) onProfileUpdate();
        } catch (error) {
            console.error('프로필 변경 실패:', error);
            toast.error('변경에 실패했습니다.');
        }
        setShowMenu(false);
        e.target.value = '';
    };

    const handleImageReset = async () => {
        openConfirm({
            title: "기본 이미지 변경",
            message: "기본 이미지로 변경하시겠습니까?",
            onConfirm: async () => {
                try {
                    let fileToUpload = null;
                    let message = "기본 이미지로 변경되었습니다.";

                    // 1. GitHub 연동 유저라면 GitHub 아바타 우선 시도
                    if (githubUrl) {
                        try {
                            const username = githubUrl.split('/').pop() || '';
                            if (username) {
                                // GitHub Avatar URL (공개 URL)
                                const response = await fetch(`https://github.com/${username}.png`, { mode: 'cors' });
                                if (response.ok) {
                                    const blob = await response.blob();
                                    fileToUpload = new File([blob], "github_profile.png", { type: "image/png" });
                                    message = "GitHub 프로필로 변경되었습니다.";
                                }
                            }
                        } catch (e) {
                            console.warn("GitHub Profile Fetch Failed, Using Initials", e);
                        }
                    }

                    // 2. GitHub 실패 혹은 미연동 시 이니셜 아바타 생성
                    if (!fileToUpload) {
                        fileToUpload = await generateAvatarFile(nickname);
                    }

                    // 3. 이미지 업로드 (delete 대신 update 사용)
                    if (fileToUpload) {
                        await updateProfileImage(fileToUpload);
                        toast.success(message);
                        if (onProfileUpdate) onProfileUpdate();
                    }

                } catch (error) {
                    console.error('이미지 초기화 실패:', error);
                    toast.error('초기화에 실패했습니다.');
                }
                setShowMenu(false);
            }
        });
    };

    const formattedDate = createdAt
        ? `${new Date(createdAt).getFullYear()}년 ${new Date(createdAt).getMonth() + 1}월 가입`
        : '-';

    const bgColor = getPastelColor(nickname);
    const initial = nickname ? nickname.charAt(0).toUpperCase() : 'U';

    return (
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-24">
            {/* Profile Image Section */}
            <div className="relative group shrink-0" ref={menuRef}>
                <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/*"
                    onChange={handleFileChange}
                />

                {/* 프로필 이미지 표시 */}
                {profileImage && !imageError ? (
                    <img
                        src={profileImage}
                        alt={nickname}
                        className="w-[197px] h-[197px] rounded-full object-cover shadow-lg"
                        onError={() => setImageError(true)}
                    />
                ) : (
                    <div
                        className="w-[197px] h-[197px] rounded-full flex items-center justify-center text-white text-6xl font-bold shadow-lg"
                        style={{ backgroundColor: bgColor }}
                    >
                        {initial}
                    </div>
                )}

                <button
                    onClick={() => setShowMenu(!showMenu)}
                    className="absolute bottom-3 right-3 p-2 bg-[#E8E8E8] rounded-full text-black hover:bg-[#d4d4d4] transition-colors cursor-pointer shadow-md z-10"
                    title="프로필 사진 설정"
                >
                    <Camera size={20} />
                </button>

                {showMenu && (
                    <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 w-48 bg-white rounded-lg shadow-xl border border-gray-100 overflow-hidden z-50 flex flex-col animated fadeIn text-left">
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors w-full"
                        >
                            <ImageIcon size={16} className="text-gray-500" />
                            <span>사진 변경하기</span>
                        </button>
                        <button
                            onClick={handleImageReset}
                            className="flex items-center gap-3 px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors border-t border-gray-100 w-full"
                        >
                            <RefreshCw size={16} />
                            <span>기본 이미지로 변경</span>
                        </button>
                    </div>
                )}
            </div>

            {/* Profile Info Section - Right of Image */}
            <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
                <h2 className="text-[35px] font-bold text-white mb-1 leading-tight">
                    {nickname || '닉네임 불러오는 중...'}
                </h2>
                <p className="text-[18px] text-white mb-6 font-normal">
                    {description}
                </p>

                <div className="flex flex-col space-y-2 w-full items-start">
                    <div className="flex items-center gap-3 text-[16px] text-[#E1E1E1]">
                        <Mail size={20} className="shrink-0" />
                        <span className="font-light underline decoration-1 underline-offset-4">{email}</span>
                    </div>
                    {/* Github Link */}
                    {githubUrl && (
                        <div className="flex items-center gap-3 text-[16px] text-[#E1E1E1]">
                            <Github size={20} className="shrink-0" />
                            <a
                                href={githubUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-light underline decoration-1 underline-offset-4 hover:text-white transition-colors"
                            >
                                {githubUrl}
                            </a>
                        </div>
                    )}
                    {team && (
                        <div className="flex items-center gap-3 text-[16px] text-[#E1E1E1]">
                            <MapPin size={20} className="shrink-0" />
                            <span className="font-light">{team}</span>
                        </div>
                    )}
                    <div className="flex items-center gap-3 text-[16px] text-[#E1E1E1]">
                        <Calendar size={20} className="shrink-0" />
                        <span className="font-light">{formattedDate}</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProfileSection;
