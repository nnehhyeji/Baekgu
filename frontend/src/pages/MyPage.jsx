import React from 'react';
import Sidebar from '../components/features/mypage/Sidebar';
import ProfileSection from '../components/features/mypage/ProfileSection';
import ActivityGraph from '../components/features/mypage/ActivityGraph';
import StatsSection from '../components/features/mypage/StatsSection';
import ResumeList from '../components/features/mypage/ResumeList';
import BookmarkList from '../components/features/mypage/BookmarkList';

const MyPage = () => {
    return (
        <div className="min-h-screen bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col md:flex-row gap-12">
                {/* Left Sidebar - Fixed width on Desktop */}
                <div className="w-full md:w-48 shrink-0">
                    <Sidebar />
                </div>

                {/* Main Content */}
                <div className="flex-1 flex flex-col gap-12 max-w-5xl">
                    {/* Top Section: Profile + Graph */}
                    <div id="profile-section" className="flex flex-col lg:flex-row items-start gap-12 lg:gap-20">
                        <ProfileSection />
                        {/* 
                            Activity Graph Wrapper 
                            - lg:justify-end: 데스크탑에서 우측 정렬 (이미지처럼 프로필과 떨어뜨려 배치하되, gap으로 제어)
                            - gap-20으로 프로필과 그래프 사이 간격을 넉넉히 줌 
                        */}
                        <div className="flex-1 flex justify-start lg:justify-end lg:pt-4">
                            <ActivityGraph />
                        </div>
                    </div>

                    {/* Stats */}
                    <StatsSection />

                    {/* Divider Line */}
                    <hr className="border-gray-100" />

                    {/* Resumes */}
                    <div id="resume-section">
                        <ResumeList />
                    </div>

                    {/* Bookmarks */}
                    <div id="bookmark-section">
                        <BookmarkList />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MyPage;
