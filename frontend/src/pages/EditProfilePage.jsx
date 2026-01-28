import React from 'react';
import Sidebar from '../components/features/mypage/Sidebar';
import EditProfileForm from '../components/features/mypage/EditProfileForm';

const EditProfilePage = () => {
    return (
        <div className="min-h-screen bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col md:flex-row gap-12">
                {/* Left Sidebar */}
                <div className="w-full md:w-48 shrink-0">
                    <Sidebar />
                </div>

                {/* Main Content Form */}
                <div className="flex-1 max-w-5xl">
                    <EditProfileForm />
                </div>
            </div>
        </div>
    );
};

export default EditProfilePage;
