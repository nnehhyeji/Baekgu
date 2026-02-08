import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';
import useModalStore from '../../store/useModalStore';
import { toast } from 'react-toastify';
import { Wallet } from 'lucide-react';
import { getMyPage } from '../../api/userApi';
import { Z_INDEX } from '../../constants/zIndex';

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, logout, login, token, isAuthenticated } = useAuthStore();
  const { openConfirm } = useModalStore();
  const navigate = useNavigate();
  const location = useLocation();

  // 유저 정보 동기화 (크레딧 등 최신 정보 유지)
  useEffect(() => {
    const fetchLatestUserInfo = async () => {
      if (user && token) {
        try {
          const latestInfo = await getMyPage();
          login(latestInfo, token);
        } catch (error) {
          console.error('Failed to sync user info in Navbar:', error);
        }
      }
    };

    // 마이페이지나 크레딧 관련 페이지 이동 시 정보 갱신
    if (location.pathname.startsWith('/mypage')) {
      fetchLatestUserInfo();
    }
  }, [location.pathname, token]);

  // 라이트 모드 강제 여부 확인 (Loading 컴포넌트 등에서 사용)
  const [isForcedLight, setIsForcedLight] = useState(false);

  useEffect(() => {
    const checkForcedLight = () => {
      setIsForcedLight(document.body.classList.contains('light-navbar'));
    };

    // 초기 체크
    checkForcedLight();

    // 클래스 변화 감지
    const observer = new MutationObserver(checkForcedLight);
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });

    return () => observer.disconnect();
  }, []);

  const lightBgPages = ['/cover-letter/write', '/ai-reports/select-repo', '/ai-reports/setting'];
  const isLightBgPage = lightBgPages.includes(location.pathname) || isForcedLight;

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // 보호된 메뉴 클릭 핸들러
  const handleNavClick = (e, nav) => {
    // 1. 로그인 여부 체크가 필요한 메뉴들
    const protectedPaths = ['/ai-reports', '/cover-letters', '/chat', '/mypage'];
    const isProtected = protectedPaths.some(path => nav.to.startsWith(path));

    if (isProtected && !isAuthenticated) {
      e.preventDefault();
      openConfirm({
        message: '로그인이 필요한 서비스입니다.\n로그인 페이지로 이동하시겠습니까?',
        onConfirm: () => {
          setIsMenuOpen(false);
          navigate('/login');
        }
      });
      return;
    }

    // 2. 로그인 상태이나 Git 연동이 필요한 리포트 분석 메뉴 특수 처리
    if (nav.to === "/ai-reports" && user && user.userRole === "USER") {
      e.preventDefault();
      toast.error("Git 계정을 연동한 후 이용해 주세요.");
      navigate("/mypage");
      setIsMenuOpen(false);
      return;
    }

    // 그 외 일반 메뉴일 경우 사이드바 닫기 (모바일 대응)
    setIsMenuOpen(false);
  };

  const navBgColor = isLightBgPage ? 'bg-[#F5F5F5]' : 'bg-black';
  const textColor = isLightBgPage ? 'text-black' : 'text-white';
  const hoverTextColor = isLightBgPage ? 'hover:text-gray-600' : 'hover:text-gray-300';
  const iconColor = isLightBgPage ? 'text-black' : 'text-white';

  return (
    <nav className={`w-full h-14 flex items-center px-5 ${navBgColor} relative transition-colors duration-300 overflow-visible`} style={{ zIndex: Z_INDEX.NAVBAR }}>
      {/* 좌측: 햄버거 메뉴 & 로고 */}
      <div className="flex items-center z-10 shrink-0">
        {/* 햄버거 아이콘 */}
        <button
          className={`p-1 ${iconColor} focus:outline-none`}
          onClick={toggleMenu}
          aria-label="Toggle navigation"
        >
          {isMenuOpen ? (
            // X Icon
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-[28px] h-[28px]">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            // Menu Icon
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-[28px] h-[28px]">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          )}
        </button>

        {/* Logo */}
        <Link to="/" className={`font-pixelify text-[30px] leading-[38px] tracking-[-0.1em] ${textColor} ml-6`}>
          109
        </Link>
      </div>

      {/* 중앙: 데스크톱 네비게이션 */}
      <div className="hidden min-[900px]:flex items-center gap-10 ml-16">
        {[
          { to: "/", label: "홈" },
          { to: "/job-postings", label: "채용공고" },
          { to: "/ai-reports", label: "리포트 분석", secondaryPath: "/ai-reports" },
          { to: "/cover-letters", label: "자기소개서 작성", secondaryPath: "/cover-letter/write" },
          { to: "/chat", label: "채팅" },
          { to: "/mypage", label: "마이페이지" },
        ].map((nav) => {
          const isActive = location.pathname === nav.to || (nav.secondaryPath && location.pathname.startsWith(nav.secondaryPath));
          const highlightColor = isLightBgPage ? "#9FAA7C" : "#DBF06D";
          const baseStyle = `font-wix text-[15px] transition-all duration-200 relative py-1 whitespace-nowrap`;
          const activeStyle = isActive
            ? "font-bold"
            : `${textColor} hover:after:content-[''] hover:after:absolute hover:after:bottom-0 hover:after:left-0 hover:after:w-full hover:after:h-[1px] hover:after:bg-current`;

          return (
            <Link
              key={nav.to}
              to={nav.to}
              onClick={(e) => handleNavClick(e, nav)}
              className={`${baseStyle} ${activeStyle}`}
              style={isActive ? { color: highlightColor } : {}}
            >
              {nav.label}
              {isActive && (
                <span
                  className="absolute bottom-0 left-0 w-full h-[2px]"
                  style={{ backgroundColor: highlightColor }}
                />
              )}
            </Link>
          );
        })}
      </div>

      {/* 우측: 유저 정보 */}
      <div className="hidden min-[900px]:flex items-center ml-auto relative">
        {user ? (
          <div className="flex items-center gap-1">
            {/* Credit Display - Minimalist Hover Expand */}
            <Link
              to="/mypage/credit"
              className={`group flex items-center h-8 transition-all duration-300 ${textColor} ${hoverTextColor}`}
            >
              <div className={`flex items-center gap-2 px-2.5 py-1 rounded-full transition-all duration-300 ${isLightBgPage ? 'hover:bg-gray-200' : 'hover:bg-white/10'}`}>
                <Wallet
                  size={20}
                  strokeWidth={1.5}
                  className={`shrink-0 transition-colors ${isLightBgPage ? 'text-gray-500 group-hover:text-black' : 'text-gray-400 group-hover:text-white'}`}
                />
                <div className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-500 ease-in-out">
                  <span className="whitespace-nowrap ml-1 text-[14px] font-medium">
                    {(user.userCredit || 0).toLocaleString()} <span className="text-[12px] opacity-70">credits</span>
                  </span>
                </div>
              </div>
            </Link>

            <Link to="/mypage" className={`font-wix text-[15px] ${textColor} ${hoverTextColor} transition-colors`}>
              {user.nickname || user.email?.split('@')[0] || '사용자'}님
            </Link>
            <button
              onClick={handleLogout}
              className={`${isLightBgPage ? 'text-gray-500 hover:text-black' : 'text-gray-400 hover:text-white'} transition-colors ml-2`}
              aria-label="Logout"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
              </svg>
            </button>
          </div>
        ) : (
          <div className='relative'>
            <Link to="/login" className={`font-wix text-[15px] ${textColor} ${hoverTextColor} transition-colors`}>로그인이 필요합니다.</Link>

            {/* Welcome Tooltip */}
            <div className="absolute top-[32px] left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none animate-bounce origin-top" style={{ zIndex: Z_INDEX.NAVBAR_TOOLTIP }}>
              <div className="relative flex flex-col items-center filter drop-shadow-sm">
                {/* 꼬리 */}
                <div className="w-0 h-0 border-l-[3px] border-l-transparent border-r-[3px] border-r-transparent border-b-[4px] border-b-[#DBF06D]"></div>
                {/* 박스 */}
                <div className="bg-[#DBF06D] rounded-[4px] px-2 py-0.5">
                  <span className="font-wix text-[9px] font-light text-black block leading-tight">Welcome !</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 모바일 사이드바 (Backdrop + Content) */}
      <div
        className={`fixed inset-0 z-[60] transition-opacity duration-300 ${isMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
      >
        {/* Backdrop (Dark Background) */}
        <div
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={() => setIsMenuOpen(false)}
        />

        {/* Sidebar Content */}
        <div
          className={`absolute top-0 left-0 h-full w-[240px] ${navBgColor} shadow-2xl transition-transform duration-300 ease-in-out flex flex-col p-6 space-y-8 ${isMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}
        >
          {/* Sidebar Logo / Top Header */}
          <div className="flex items-center justify-between">
            <Link to="/" className={`font-pixelify text-[30px] leading-[38px] tracking-[-0.1em] ${textColor}`} onClick={() => setIsMenuOpen(false)}>
              109
            </Link>
            <button
              className={`p-1 ${textColor} hover:opacity-70 transition-opacity`}
              onClick={() => setIsMenuOpen(false)}
              aria-label="Close menu"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-[28px] h-[28px]">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Navigation Links */}
          <div className="flex flex-col space-y-7 pt-12">
            {[
              { to: "/", label: "홈" },
              { to: "/job-postings", label: "채용공고" },
              { to: "/ai-reports", label: "리포트 분석", secondaryPath: "/ai-reports" },
              { to: "/cover-letters", label: "자기소개서 작성", secondaryPath: "/cover-letter/write" },
              { to: "/chat", label: "채팅" },
              { to: "/mypage", label: "마이페이지" },
            ].map((nav) => {
              const isActive = location.pathname === nav.to || (nav.secondaryPath && location.pathname.startsWith(nav.secondaryPath));
              const highlightColor = isLightBgPage ? "#9FAA7C" : "#DBF06D";
              const activeStyle = isActive
                ? "font-bold"
                : `${textColor} relative after:content-[''] after:absolute after:bottom-[-2px] after:left-0 after:w-0 hover:after:w-full after:h-[1px] after:bg-current after:transition-all after:duration-300`;

              return (
                <Link
                  key={nav.to}
                  to={nav.to}
                  className={`font-wix text-[15px] transition-all duration-200 py-1 border-b-2 w-fit ${activeStyle}`}
                  style={isActive
                    ? { color: highlightColor, borderBottomColor: highlightColor }
                    : { borderBottomColor: "transparent" }
                  }
                  onClick={(e) => handleNavClick(e, nav)}
                >
                  {nav.label}
                </Link>
              );
            })}
          </div>

          <div className={`mt-auto pt-6 border-t ${isLightBgPage ? 'border-gray-200' : 'border-gray-800'}`}>
            {user ? (
              <div className="flex flex-col gap-5">
                <Link to="/mypage" className={`text-[16px] font-bold ${textColor}`} onClick={() => setIsMenuOpen(false)}>
                  {user.nickname}님
                </Link>

                <Link
                  to="/mypage/credit"
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center gap-3 p-3 rounded-xl border ${isLightBgPage ? 'bg-white border-gray-100' : 'bg-white/5 border-white/10'} hover:scale-[1.02] transition-transform`}
                >
                  <Wallet size={20} className={textColor} />
                  <span className={`text-[14px] font-bold ${textColor}`}>{(user.userCredit || 0).toLocaleString()}</span>
                </Link>

                <button
                  onClick={() => {
                    handleLogout();
                    setIsMenuOpen(false);
                  }}
                  className={`flex items-center justify-center gap-2 w-full py-3 rounded-xl text-[14px] font-medium transition-colors ${isLightBgPage ? 'hover:bg-gray-100 border border-gray-200 text-black' : 'hover:bg-white/10 text-gray-400 border border-white/10'}`}
                >
                  로그아웃
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
                  </svg>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className={`flex items-center justify-center w-full py-3 rounded-xl text-[14px] font-bold transition-colors ${isLightBgPage ? 'bg-black text-white hover:bg-black/90' : 'bg-white text-black hover:bg-white/90'}`}
                onClick={() => setIsMenuOpen(false)}
              >
                Login
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
