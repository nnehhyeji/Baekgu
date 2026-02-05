import React, { useEffect, useState } from 'react';
import Sidebar from '../components/features/mypage/Sidebar';
import ProfileSection from '../components/features/mypage/ProfileSection';
import ActivityGraph from '../components/features/mypage/ActivityGraph';
import StatsSection from '../components/features/mypage/StatsSection';
import ResumeList from '../components/features/mypage/ResumeList';
import BookmarkList from '../components/features/mypage/BookmarkList';
import CreditChargeSection from '../components/features/mypage/CreditChargeSection';
import { getMyPage } from '../api/userApi';
import { getCoverLetters } from '../api/coverLetterApi';
import { toast } from 'react-toastify';

const MyPage = () => {
    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [resumeCount, setResumeCount] = useState(0);

    const fetchMyPageData = async () => {
        try {
            setLoading(true);
            const [userData, coverLetterData] = await Promise.all([
                getMyPage(),
                getCoverLetters({ page: 0, size: 1 }) // 전체 자소서 개수 파악
            ]);
            setUserData(userData);

            if (coverLetterData?.data?.page) {
                setResumeCount(coverLetterData.data.page.totalElements);
            }
        } catch (error) {
            console.error("마이페이지 정보 로딩 실패:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMyPageData();
    }, []);

    // API 데이터 -> StatsSection props 매핑
    const statsData = userData ? {
        bookmarkCount: userData.bookmarkCount,
        analysisCount: userData.reportCount,
        passRate: typeof userData.passRate === 'number' ? userData.passRate.toFixed(1) : userData.passRate,
        resumeCount: resumeCount
    } : null;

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
                {/* Left Sidebar - Fixed width on Desktop */}
                <div className="w-full md:w-48 shrink-0">
                    <Sidebar userData={userData} />
                </div>

                {/* Main Content */}
                <div className="flex-1 flex flex-col gap-12 max-w-5xl">
                    {/* Top Section: Profile + Graph */}
                    <div id="profile-section" className="flex flex-col lg:flex-row items-start gap-12 lg:gap-20">
                        {/* userData 전달, 프로필 업데이트 시 새로고침 함수 전달 */}
                        <ProfileSection userData={userData} onProfileUpdate={fetchMyPageData} />

                        {/* 
                            Activity Graph Wrapper 
                            - lg:justify-end: 데스크탑에서 우측 정렬
                            - gap-20으로 프로필과 그래프 사이 간격을 넉넉히 줌 
                        */}
                        <div className="flex-1 flex justify-start lg:justify-end lg:pt-4">
                            <ActivityGraph />
                        </div>
                    </div>

                    {/* Stats */}
                    <StatsSection stats={statsData} />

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

                    {/* Credit Charge Section */}
                    <CreditChargeSection userData={userData} onUpdate={fetchMyPageData} />
                </div>
            </div>
        </div>
    );
};

export default MyPage;
