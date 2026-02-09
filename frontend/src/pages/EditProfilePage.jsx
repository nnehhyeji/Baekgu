import React, { useEffect, useState } from 'react';
import Sidebar from '../components/features/mypage/Sidebar';
import EditProfileForm from '../components/features/mypage/EditProfileForm';
import { getMyPage } from '../api/userApi';

const EditProfilePage = () => {
    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('account');

    const editMenus = [
        { name: "← 마이페이지", id: "back-mypage", type: "link", path: "/mypage" },
        { name: "계정 설정", id: "account" },
        { name: "비밀번호 변경", id: "password" }
    ];

    useEffect(() => {
        const fetchUserData = async () => {
            try {
                setLoading(true);
                const data = await getMyPage();
                setUserData(data);
            } catch (error) {
                console.error("사용자 정보 로딩 실패:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchUserData();
    }, []);

    if (loading) {
        return (
            <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-zinc-950 font-sans relative overflow-hidden text-white">
            {/* Noise Overlay */}
            <div className="fixed inset-0 w-full h-full pointer-events-none z-[1] opacity-[0.03]">
                <svg className="w-full h-full" style={{ filter: 'contrast(100%) brightness(100%)' }}>
                    <filter id="noiseFilter">
                        <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch" />
                    </filter>
                    <rect width="100%" height="100%" filter="url(#noiseFilter)" />
                </svg>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col md:flex-row gap-16 relative z-10">
                {/* Left Sidebar */}
                <div className="w-full md:w-auto shrink-0">
                    <Sidebar
                        activeId={activeTab}
                        customMenus={editMenus}
                        onCustomClick={setActiveTab}
                    />
                </div>

                {/* Main Content Form */}
                <div className="flex-1 max-w-5xl">
                    <EditProfileForm initialData={userData} activeTab={activeTab} />
                </div>
            </div>
        </div>
    );
};

export default EditProfilePage;
