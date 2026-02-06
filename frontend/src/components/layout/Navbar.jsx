import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';
import { toast } from 'react-toastify';
import { Wallet } from 'lucide-react';
import { getMyPage } from '../../api/userApi';

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, logout, login, token } = useAuthStore();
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

  const isWritePage = location.pathname === '/cover-letter/write';

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navBgColor = isWritePage ? 'bg-[#F5F5F5]' : 'bg-black';
  const textColor = isWritePage ? 'text-black' : 'text-white';
  const hoverTextColor = isWritePage ? 'hover:text-gray-600' : 'hover:text-gray-300';
  const iconColor = isWritePage ? 'text-black' : 'text-white';

  return (
    <nav className={`w-full h-14 flex items-center px-5 ${navBgColor} relative z-50 transition-colors duration-300`}>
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
      <div className="hidden md:flex items-center gap-10 ml-16">
        <Link to="/" className={`font-wix text-[15px] ${textColor} ${hoverTextColor} transition-colors`}>홈</Link>
        <Link to="/job-postings" className={`font-wix text-[15px] ${textColor} ${hoverTextColor} transition-colors`}>채용공고</Link>
        <Link
          to="/ai-reports"
          onClick={(e) => {
            if (user && user.userRole === 'USER') {
              e.preventDefault();
              toast.error("Git 계정을 연동한 후 이용해 주세요.");
              navigate('/mypage');
            }
          }}
          className={`font-wix text-[15px] ${textColor} ${hoverTextColor} transition-colors`}
        >
          리포트 분석
        </Link>
        <Link to="/cover-letters" className={`font-wix text-[15px] ${textColor} ${hoverTextColor} transition-colors`}>자기소개서 작성</Link>
        <Link to="/chat" className={`font-wix text-[15px] ${textColor} ${hoverTextColor} transition-colors`}>채팅</Link>
        <Link to="/mypage" className={`font-wix text-[15px] ${textColor} ${hoverTextColor} transition-colors`}>마이페이지</Link>
      </div>

      {/* 우측: 유저 정보 */}
      <div className="hidden md:flex items-center ml-auto relative">
        {user ? (
          <div className="flex items-center gap-1">
            {/* Credit Display - Minimalist Hover Expand */}
            <Link
              to="/mypage/credit"
              className={`group flex items-center h-8 transition-all duration-300 ${textColor} ${hoverTextColor}`}
            >
              <div className={`flex items-center gap-2 px-2.5 py-1 rounded-full transition-all duration-300 ${isWritePage ? 'hover:bg-gray-200' : 'hover:bg-white/10'}`}>
                <Wallet size={18} className="shrink-0" />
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
              className={`${isWritePage ? 'text-gray-500 hover:text-black' : 'text-gray-400 hover:text-white'} transition-colors`}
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
            {!isWritePage && (
              <div className="absolute top-8 right-0 flex flex-col items-end pointer-events-none">
                <div className="relative mt-2 flex flex-col items-end">
                  {/* 꼬리 */}
                  <div className="mr-4 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[8px] border-b-[#DBF06D]"></div>
                  {/* 박스 */}
                  <div className="bg-[#DBF06D] rounded-[3px] px-2 py-1">
                    <span className="font-wix text-[9px] text-black block leading-[11px]">Welcome !</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 모바일 메뉴 드롭다운 */}
      {isMenuOpen && (
        <div className={`absolute top-14 left-0 w-full ${navBgColor} border-b ${isWritePage ? 'border-gray-200' : 'border-gray-800'} shadow-lg flex flex-col p-4 space-y-4 z-40`}>
          <Link to="/" className={`text-sm font-medium ${textColor} ${hoverTextColor}`} onClick={() => setIsMenuOpen(false)}>홈</Link>
          <Link to="/job-postings" className={`text-sm font-medium ${textColor} ${hoverTextColor}`} onClick={() => setIsMenuOpen(false)}>채용공고</Link>
          <Link to="/ai-reports" className={`text-sm font-medium ${textColor} ${hoverTextColor}`} onClick={() => setIsMenuOpen(false)}>리포트 분석</Link>
          <Link to="/cover-letters" className={`text-sm font-medium ${textColor} ${hoverTextColor}`} onClick={() => setIsMenuOpen(false)}>자기소개서 작성</Link>
          <Link to="/chat" className={`text-sm font-medium ${textColor} ${hoverTextColor}`} onClick={() => setIsMenuOpen(false)}>채팅</Link>
          <Link to="/mypage" className={`text-sm font-medium ${textColor} ${hoverTextColor}`} onClick={() => setIsMenuOpen(false)}>마이페이지</Link>
          <div className={`pt-2 border-t ${isWritePage ? 'border-gray-200' : 'border-gray-800'} flex items-center justify-between`}>
            {user ? (
              <div className="flex flex-col w-full gap-3">
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-3">
                    <Link to="/mypage" className={`text-sm font-medium ${textColor}`} onClick={() => setIsMenuOpen(false)}>
                      {user.nickname}님
                    </Link>
                    {/* Mobile Credit Display */}
                    <Link
                      to="/mypage/credit"
                      onClick={() => setIsMenuOpen(false)}
                      className={`flex items-center gap-2 ${textColor} opacity-80`}
                    >
                      <Wallet size={16} />
                      <span className="text-sm font-light">{(user.userCredit || 0).toLocaleString()} <span className="text-xs opacity-70">credits</span></span>
                    </Link>
                  </div>
                  <button
                    onClick={() => {
                      handleLogout();
                      setIsMenuOpen(false);
                    }}
                    className={`text-sm ${isWritePage ? 'text-gray-500 hover:text-black' : 'text-gray-400 hover:text-white'} flex items-center gap-1`}
                  >
                    로그아웃
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
                    </svg>
                  </button>
                </div>
              </div>
            ) : (
              <Link to="/login" className={`text-sm ${isWritePage ? 'text-gray-500 hover:text-black' : 'text-gray-400 hover:text-white'}`} onClick={() => setIsMenuOpen(false)}>
                로그인이 필요합니다.
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
