import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="w-full h-16 flex items-center px-8 bg-white border-b border-gray-100 relative z-50">
      {/* Left: Hamburger & Logo */}
      <div className="flex items-center gap-4 z-10 shrink-0">
        {/* Hamburger Icon (Always Visible) */}
        <button
          className="p-1 text-gray-700 hover:text-black focus:outline-none"
          onClick={toggleMenu}
          aria-label="Toggle navigation"
        >
          {isMenuOpen ? (
            // X Icon
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            // Menu Icon
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          )}
        </button>

        {/* Logo */}
        <Link to="/" className="text-2xl font-serif font-bold tracking-tighter text-black">
          109
        </Link>
      </div>

      {/* Center: Desktop Navigation (Left-aligned relative to logo) */}
      <div className="hidden md:flex items-center gap-10 text-sm font-medium text-gray-600 ml-16">
        <Link to="/" className="hover:text-black transition-colors">HOME</Link>
        <Link to="/job-postings" className="hover:text-black transition-colors">공고</Link>
        <Link to="/ai-reports" className="hover:text-black transition-colors">AI 분석 리포트</Link>
        <Link to="/cover-letters" className="hover:text-black transition-colors">AI 자기소개서</Link>
        <Link to="/chat-rooms" className="hover:text-black transition-colors">채팅</Link>
        <Link to="/mypage" className="hover:text-black transition-colors">마이페이지</Link>
      </div>

      {/* Right: Login Info (Pushed to far right) */}
      <div className="hidden md:flex items-center gap-2 z-10 ml-auto">
        {user ? (
          <div className="flex items-center gap-3">
            <Link to="/mypage" className="text-sm text-gray-800 hover:text-black transition-colors font-medium">
              {user.nickname}님
            </Link>
            <button
              onClick={handleLogout}
              className="text-gray-500 hover:text-gray-800 transition-colors"
              aria-label="Logout"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
              </svg>
            </button>
          </div>
        ) : (
          <Link to="/login" className="text-sm text-gray-500 hover:text-black transition-colors">로그인이 필요합니다.</Link>
        )}
      </div>

      {/* Mobile Menu Dropdown */}
      {isMenuOpen && (
        <div className="absolute top-16 left-0 w-full bg-white border-b border-gray-100 shadow-lg flex flex-col p-4 space-y-4 z-40">
          <Link to="/" className="text-sm font-medium text-gray-700 hover:text-black" onClick={() => setIsMenuOpen(false)}>HOME</Link>
          <Link to="/job-postings" className="text-sm font-medium text-gray-700 hover:text-black" onClick={() => setIsMenuOpen(false)}>공고</Link>
          <Link to="/ai-reports" className="text-sm font-medium text-gray-700 hover:text-black" onClick={() => setIsMenuOpen(false)}>AI 분석 리포트</Link>
          <Link to="/cover-letters" className="text-sm font-medium text-gray-700 hover:text-black" onClick={() => setIsMenuOpen(false)}>AI 자기소개서</Link>
          <Link to="/chat-rooms" className="text-sm font-medium text-gray-700 hover:text-black" onClick={() => setIsMenuOpen(false)}>채팅</Link>
          <Link to="/mypage" className="text-sm font-medium text-gray-700 hover:text-black" onClick={() => setIsMenuOpen(false)}>마이페이지</Link>
          <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
            {user ? (
              <div className="flex items-center justify-between w-full">
                <Link to="/mypage" className="text-sm font-medium text-gray-800" onClick={() => setIsMenuOpen(false)}>
                  {user.nickname}님
                </Link>
                <button
                  onClick={() => {
                    handleLogout();
                    setIsMenuOpen(false);
                  }}
                  className="text-sm text-gray-500 hover:text-black flex items-center gap-1"
                >
                  로그아웃
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
                  </svg>
                </button>
              </div>
            ) : (
              <Link to="/login" className="text-sm text-gray-500 hover:text-black" onClick={() => setIsMenuOpen(false)}>로그인이 필요합니다.</Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
