import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import useModalStore from '../../../store/useModalStore';
import { API_BASE_URL } from '../../../constants/apiUrls';

const Sidebar = ({ userData, customMenus, onCustomClick, activeId }) => {
    const { openConfirm } = useModalStore();
    const navigate = useNavigate();
    const location = useLocation();

    // 현재 활성화된 섹션 ID 상태 관리
    const [activeSection, setActiveSection] = useState('profile-section');

    // 기본 메뉴 설정
    const defaultMenus = [
        { name: "프로필", id: "profile-section", type: "scroll" },
        { name: "소셜 계정 연동", id: "social-link", type: "action" },
        { name: "정보 수정", id: "edit-profile", type: "link", path: "/mypage/edit" },
        { name: "작성 중인 자기소개서", id: "resume-section", type: "scroll" },
        { name: "북마크한 채용공고", id: "bookmark-section", type: "scroll" },
    ];

    // customMenus가 있으면 그것을 사용, 아니면 defaultMenus 사용
    const menus = customMenus || defaultMenus;
    // 외부에서 activeId가 주어지면 그것을 우선 사용
    const currentActive = activeId || activeSection;

    const isEditPage = location.pathname === '/mypage/edit';

    // 스크롤 감지 로직 (커스텀 메뉴가 없고, 메인 페이지일 때만 동작)
    useEffect(() => {
        if (customMenus) return; // 커스텀 메뉴 모드에서는 스크롤 로직 비활성화

        if (isEditPage) {
            setActiveSection('edit-profile');
            return;
        }

        const handleScroll = () => {
            const sections = ['profile-section', 'resume-section', 'bookmark-section'];
            const scrollPosition = window.scrollY + 200;

            let current = 'profile-section'; // default
            for (const sectionId of sections) {
                const element = document.getElementById(sectionId);
                if (element) {
                    const { offsetTop, offsetHeight } = element;
                    if (scrollPosition >= offsetTop && scrollPosition < offsetTop + offsetHeight + 50) {
                        current = sectionId;
                    }
                }
            }

            if (current) {
                setActiveSection(current);
            }
        };

        window.addEventListener('scroll', handleScroll);
        handleScroll();

        return () => window.removeEventListener('scroll', handleScroll);
    }, [isEditPage, customMenus]);

    const handleMenuClick = (menu) => {
        if (menu.type === 'link') {
            navigate(menu.path);
            return;
        }

        // 커스텀 핸들러가 있으면 우선 실행 (링크가 아닌 경우)
        if (onCustomClick) {
            onCustomClick(menu.id);
            return;
        }

        if (menu.type === 'action') {
            if (menu.name === "소셜 계정 연동") {
                if (userData && userData.githubUrl) {
                    toast.info("이미 깃허브 계정과 연동되어 있습니다.");
                    return;
                }
                openConfirm({
                    message: "깃허브와 연동하시겠습니까?",
                    onConfirm: () => {
                        localStorage.setItem('oauth_origin', '/mypage');
                        const redirectUri = encodeURIComponent(`${window.location.origin}/login/callback`);
                        window.location.href = `${API_BASE_URL}/auth/oauth/github?redirect_uri=${redirectUri}`;
                    }
                });
            }
        } else {
            if (isEditPage) {
                navigate('/mypage');
            } else {
                handleScrollTo(menu.id);
            }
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
            setActiveSection(id);
        }
    };

    return (
        <aside className="w-full sticky top-24">
            <nav className="flex flex-col space-y-4">
                {menus.map((menu, index) => {
                    let isActive = currentActive === menu.id;

                    // 기본 모드에서 수정 페이지일 때 '정보 수정' 강제 활성화 처리 (위 로직과 중복되지만 안전장치)
                    if (!customMenus && isEditPage && menu.id === 'edit-profile') {
                        isActive = true;
                    }

                    return <button
                        key={index}
                        onClick={() => handleMenuClick(menu)}
                        className={`text-left text-sm transition-all duration-300 ease-in-out ${isActive
                            ? 'font-bold text-[#DBF06D] border-b-2 border-[#DBF06D] w-fit pb-0.5 translate-x-1'
                            : 'text-white hover:text-[#DBF06D]/80 font-medium border-b-2 border-transparent pb-0.5'
                            }`}
                    >
                        {menu.name}
                    </button>
                })}
            </nav>
        </aside >
    );
};

export default Sidebar;
