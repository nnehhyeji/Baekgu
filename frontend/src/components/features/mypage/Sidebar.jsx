import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../../../constants/apiUrls';

const Sidebar = ({ userData }) => {
    const navigate = useNavigate();
    const location = useLocation();

    // 현재 활성화된 섹션 ID 상태 관리
    const [activeSection, setActiveSection] = useState('profile-section');

    // 메뉴 설정
    // type: 'scroll' (내부 스크롤), 'link' (페이지 이동), 'action' (함수 실행)
    const menus = [
        { name: "프로필", id: "profile-section", type: "scroll" },
        { name: "소셜 계정 연동", id: "social-link", type: "action" },
        { name: "정보 수정", id: "edit-profile", type: "link", path: "/mypage/edit" },
        { name: "작성 중인 자기소개서", id: "resume-section", type: "scroll" },
        { name: "북마크한 채용공고", id: "bookmark-section", type: "scroll" },
    ];

    const isEditPage = location.pathname === '/mypage/edit';

    // 스크롤 감지 로직 (메인 페이지일 때만 동작)
    useEffect(() => {
        if (isEditPage) {
            setActiveSection('edit-profile');
            return;
        }

        const handleScroll = () => {
            const sections = ['profile-section', 'resume-section', 'bookmark-section'];

            // 현재 뷰포트 상단에서 약간 아래 지점
            const scrollPosition = window.scrollY + 200;

            // 현재 위치에 해당하는 섹션 찾기
            let current = 'profile-section'; // default
            for (const sectionId of sections) {
                const element = document.getElementById(sectionId);
                if (element) {
                    const { offsetTop, offsetHeight } = element;
                    // 스크롤 위치가 섹션 영역 안에 있으면
                    if (scrollPosition >= offsetTop && scrollPosition < offsetTop + offsetHeight + 50) {
                        current = sectionId;
                    }
                }
            }

            // 발견된 섹션이 있으면 상태 업데이트 
            if (current) {
                setActiveSection(current);
            }
        };

        window.addEventListener('scroll', handleScroll);
        handleScroll(); // 초기 실행

        return () => window.removeEventListener('scroll', handleScroll);
    }, [isEditPage]);

    const handleMenuClick = (menu) => {
        if (menu.type === 'link') {
            navigate(menu.path);
        } else if (menu.type === 'action') {
            if (menu.name === "소셜 계정 연동") {
                // 이미 연동된 경우 (userData.githubUrl 존재)
                if (userData && userData.githubUrl) {
                    alert("이미 깃허브 계정과 연동되어 있습니다.");
                    return;
                }

                // 연동 프로세스 시작
                const confirmLink = window.confirm("깃허브와 연동하시겠습니까?");
                if (confirmLink) {
                    localStorage.setItem('oauth_origin', '/mypage');
                    // 백엔드 OAuth 엔드포인트로 이동
                    const redirectUri = encodeURIComponent(`${window.location.origin}/login/callback`);
                    window.location.href = `${API_BASE_URL}/auth/oauth/github?redirect_uri=${redirectUri}`;
                }
            }
        } else {
            // type === 'scroll'
            if (isEditPage) {
                // 수정 페이지에서 스크롤 메뉴 클릭 시 메인으로 이동
                navigate('/mypage');
                // 필요 시: 메인 이동 후 해당 섹션으로 자동 스크롤 로직 추가 가능
                // (현재는 간단히 메인으로 이동만 처리)
            } else {
                handleScrollTo(menu.id);
            }
        }
    };

    const handleScrollTo = (id) => {
        const element = document.getElementById(id);
        if (element) {
            const headerOffset = 100; // 좀 더 여유있게
            const elementPosition = element.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

            window.scrollTo({
                top: offsetPosition,
                behavior: "smooth"
            });
            // 클릭 시 즉시 활성화 상태 업데이트
            setActiveSection(id);
        }
    };

    return (
        <aside className="w-full sticky top-24">
            <nav className="flex flex-col space-y-4">
                {menus.map((menu, index) => {
                    let isActive = activeSection === menu.id;

                    // 수정 페이지에서는 '정보 수정'만 활성화
                    if (isEditPage) {
                        if (menu.id === 'edit-profile') isActive = true;
                        else isActive = false;
                    }

                    return (
                        <button
                            key={index}
                            onClick={() => handleMenuClick(menu)}
                            className={`text-left text-sm transition-all duration-300 ease-in-out ${isActive
                                ? 'font-bold text-gray-900 border-b-2 border-gray-900 w-fit pb-0.5 translate-x-1'
                                : 'text-gray-500 hover:text-gray-800 font-medium border-b-2 border-transparent pb-0.5'
                                }`}
                        >
                            {menu.name}
                        </button>
                    );
                })}
            </nav>
        </aside>
    );
};

export default Sidebar;
