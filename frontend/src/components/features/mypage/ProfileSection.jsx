import React, { useRef } from 'react';
import { Mail, Github, MapPin, Calendar, Camera, Trash2 } from 'lucide-react';
import { updateProfileImage, deleteProfileImage } from '../../../api/userApi';
import { toast } from 'react-toastify';

const ProfileSection = ({ userData, onProfileUpdate }) => {
    const fileInputRef = useRef(null);
    const [imageError, setImageError] = React.useState(false);

    // userData가 변경되면 에러 상태 초기화 (새 이미지가 들어왔을 수 있으므로)
    React.useEffect(() => {
        setImageError(false);
    }, [userData?.profileImage]);

    const handleImageClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            await updateProfileImage(file);
            toast.success('프로필 이미지가 변경되었습니다.');
            if (onProfileUpdate) onProfileUpdate(); // 상위 컴포넌트에 갱신 요청
        } catch (error) {
            console.error('프로필 이미지 변경 실패:', error);
            toast.error('프로필 이미지 변경에 실패했습니다.');
        }
    };

    const handleImageDelete = async () => {
        if (!window.confirm("프로필 이미지를 삭제하시겠습니까?")) return;

        try {
            await deleteProfileImage();
            toast.success('프로필 이미지가 삭제되었습니다.');
            if (onProfileUpdate) onProfileUpdate(); // 상위 컴포넌트에 갱신 요청 (기본 이미지로 변경됨)
        } catch (error) {
            console.error('프로필 이미지 삭제 실패:', error);
            toast.error('프로필 이미지 삭제에 실패했습니다.');
        }
    };

    // userData가 없을 때의 대비 (Skeleton 대신 빈 값 처리)
    const {
        nickname = '사용자',
        description = '한 줄 소개가 없습니다.',
        email = '-',
        githubUrl = '',
        createdAt,
        profileImage,
        team
    } = userData || {};

    // 가입일 포맷팅 (YYYY-MM-DDT... -> YYYY년 M월 가입)
    const formattedDate = createdAt
        ? `${new Date(createdAt).getFullYear()}년 ${new Date(createdAt).getMonth() + 1}월 가입`
        : '-';

    // 기본 프로필 이미지 (이니셜) - 한글도 첫 글자 따서 보여줌
    const initial = nickname ? nickname.charAt(0).toUpperCase() : 'U';

    return (
        <div className="flex flex-col items-center sm:items-start max-w-xs">
            {/* Profile Image & Badge */}
            <div className="relative mb-4 group">
                <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/*"
                    onChange={handleFileChange}
                />

                {profileImage && !imageError ? (
                    <img
                        src={profileImage}
                        alt={nickname}
                        className="w-32 h-32 rounded-full object-cover border-2 border-white shadow-sm"
                        onError={() => setImageError(true)}
                    />
                ) : (
                    <div className="w-32 h-32 rounded-full bg-[#A3B18A] flex items-center justify-center text-white text-5xl font-light">
                        {initial}
                    </div>
                )}

                <div className="absolute bottom-0 right-0 flex gap-1">
                    {/* 삭제 버튼 (이미지가 있을 때만 표시) */}
                    {profileImage && (
                        <button
                            onClick={handleImageDelete}
                            className="p-2 bg-white rounded-full border border-gray-200 text-gray-500 hover:text-red-500 hover:border-red-200 transition-colors shadow-sm"
                            title="이미지 삭제"
                        >
                            <Trash2 size={16} />
                        </button>
                    )}

                    {/* 수정/업로드 버튼 */}
                    <button
                        onClick={handleImageClick}
                        className="p-2 bg-[#D9E3CC] rounded-full border-2 border-white text-[#5F6C4B] hover:bg-[#C5D1B8] transition-colors cursor-pointer shadow-sm"
                        title="이미지 변경"
                    >
                        <Camera size={18} />
                    </button>
                </div>
            </div>

            {/* Name & Greeting */}
            <h2 className="text-2xl font-bold text-gray-900 mb-1 min-h-[32px]">
                {nickname || '닉네임 불러오는 중...'}
            </h2>
            <p className="text-sm text-gray-600 mb-6 font-medium break-keep">
                {description}
            </p>

            {/* Info List */}
            <div className="flex flex-col space-y-3 w-full">
                <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Mail size={16} />
                    <span className="underline decoration-gray-300 underline-offset-2 break-all">{email}</span>
                </div>
                {githubUrl && (
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                        <Github size={16} />
                        <a href={githubUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-gray-300 underline-offset-2 break-all">
                            {githubUrl}
                        </a>
                    </div>
                )}
                {team && (
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                        <MapPin size={16} />
                        <span>{team}</span>
                    </div>
                )}
                <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Calendar size={16} />
                    <span>{formattedDate}</span>
                </div>
            </div>
        </div>
    );
};

export default ProfileSection;
