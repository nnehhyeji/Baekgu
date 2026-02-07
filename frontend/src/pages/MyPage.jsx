import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import ProfileSection from '../components/features/mypage/ProfileSection';
import ActivityGraph from '../components/features/mypage/ActivityGraph';
import StatsSection from '../components/features/mypage/StatsSection';
import ResumeList from '../components/features/mypage/ResumeList';
import BookmarkList from '../components/features/mypage/BookmarkList';
import { getMyPage } from '../api/userApi';
import { getCoverLetters } from '../api/coverLetterApi';
import { API_BASE_URL } from '../constants/apiUrls';
import { toast } from 'react-toastify';

import useModalStore from '../store/useModalStore';

const MyPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [resumeCount, setResumeCount] = useState(0);
    const { openConfirm } = useModalStore();

    // ... (fetchMyPageData, useEffect, statsData, menus logic remain same)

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

    // Navigation Menu Logic
    const isGithubLinked = !!(userData && userData.githubUrl);

    const menus = [
        { name: "프로필", id: "profile-section", type: "scroll", style: "bg-[#E8E8E8] text-black w-[96px]" },
        {
            name: "소셜 계정 연동",
            id: "social-link",
            type: "action",
            style: isGithubLinked
                ? "bg-[#DBF06D] text-black w-[135px] font-bold"
                : "bg-[#E8E8E8] text-black w-[135px] font-bold"
        },
        { name: "정보 수정", id: "edit-profile", type: "link", path: "/mypage/edit", style: "bg-[#E8E8E8] text-black w-[96px]" },
        { name: "작성 중인 자기소개서", id: "resume-section", type: "scroll", style: "bg-[#E8E8E8] text-black w-[183px]" },
        { name: "북마크한 채용공고", id: "bookmark-section", type: "scroll", style: "bg-[#E8E8E8] text-black w-[169px]" },
        { name: "크레딧 관리", id: "credit-manage", type: "link", path: "/mypage/credit", style: "bg-[#E8E8E8] text-black w-[120px]" },
    ].filter(menu => {
        if (userData?.githubUrl && menu.name === "소셜 계정 연동") {
            return false;
        }
        return true;
    });

    const handleMenuClick = (menu) => {
        if (menu.type === 'link') {
            if (menu.name === "크레딧 관리") {
                if (userData?.userRole === 'USER') {
                    toast.error("Git 계정을 연동한 후 이용해 주세요.");
                    handleScrollTo("social-link");
                    return;
                }
            }
            navigate(menu.path);
        } else if (menu.type === 'action') {
            if (menu.name === "소셜 계정 연동") {
                if (userData && userData.githubUrl) {
                    toast.info("이미 깃허브 계정과 연동되어 있습니다.");
                    return;
                }

                openConfirm({
                    title: "소셜 계정 연동",
                    message: "깃허브와 연동하시겠습니까?\n연동 시 다양한 AI 기능을 사용할 수 있습니다.",
                    confirmText: "연동하기",
                    onConfirm: () => {
                        localStorage.setItem('oauth_origin', '/mypage');
                        const redirectUri = encodeURIComponent(`${window.location.origin}/login/callback`);
                        window.location.href = `${API_BASE_URL}/auth/oauth/github?redirect_uri=${redirectUri}`;
                    }
                });
            }
        } else {
            handleScrollTo(menu.id);
        }
    };

    const handleScrollTo = (id) => {
        const element = document.getElementById(id);
        if (element) {
            const headerOffset = 100;
            const elementPosition = element.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

            window.scrollTo({
                top: offsetPosition,
                behavior: "smooth"
            });
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-black text-white">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-32 pb-12 flex flex-col gap-12">

                {/* Top Section: Profile + Graph */}
                <div id="profile-section" className="flex flex-col lg:flex-row items-center lg:items-start gap-12 lg:gap-20">
                    {/* userData 전달, 프로필 업데이트 시 새로고침 함수 전달 */}
                    <div className="shrink-0">
                        <ProfileSection userData={userData} onProfileUpdate={fetchMyPageData} />
                    </div>

                    {/* Activity Graph */}
                    <div className="flex-1 w-full lg:w-auto flex justify-center lg:justify-end">
                        <ActivityGraph />
                    </div>
                </div>

                {/* Navigation Buttons Row */}
                <div className="flex flex-wrap justify-center gap-4 mb-8">
                    {menus.map((menu, index) => (
                        <button
                            key={index}
                            onClick={() => handleMenuClick(menu)}
                            className={`${menu.style} font-bold h-[30px] rounded-[7px] flex items-center justify-center text-[16px] hover:scale-105 hover:shadow-[0_0_15px_rgba(255,255,255,0.3)] transform transition-all duration-200 shadow-md`}
                        >
                            {menu.name}
                        </button>
                    ))}
                </div>

                {/* Stats */}
                <StatsSection stats={statsData} />

                {/* Divider Line */}
                <hr className="border-gray-600" />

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
    );
};

export default MyPage;
