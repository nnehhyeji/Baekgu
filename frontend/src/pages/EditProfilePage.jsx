import React, { useEffect, useState } from 'react';
import Sidebar from '../components/features/mypage/Sidebar';
import EditProfileForm from '../components/features/mypage/EditProfileForm';
import { getMyPage } from '../api/userApi';

const EditProfilePage = () => {
    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);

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
            <div className="min-h-screen bg-white flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col md:flex-row gap-12">
                {/* Left Sidebar */}
                <div className="w-full md:w-48 shrink-0">
                    <Sidebar />
                </div>

                {/* Main Content Form */}
                <div className="flex-1 max-w-5xl">
                    <EditProfileForm initialData={userData} />
                </div>
            </div>
        </div>
    );
};

export default EditProfilePage;
