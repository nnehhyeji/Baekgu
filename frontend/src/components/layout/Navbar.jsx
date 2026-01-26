import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  return (
    <nav className="w-full h-16 flex items-center justify-between px-8 bg-white border-b border-gray-100 relative z-50">
      {/* Left: Hamburger & Logo */}
      <div className="flex items-center gap-4">
        {/* Hamburger Icon (Mobile/Tablet) */}
        <button
          className="p-1 md:hidden text-gray-700 hover:text-black focus:outline-none"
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

      {/* Center: Desktop Navigation */}
      <div className="hidden md:flex items-center gap-10 text-sm font-medium text-gray-600">
        <Link to="/" className="hover:text-black transition-colors">HOME</Link>
        <Link to="/job-postings" className="hover:text-black transition-colors">공고</Link>
        <Link to="/ai-reports" className="hover:text-black transition-colors">AI 분석 리포트</Link>
        <Link to="/cover-letters" className="hover:text-black transition-colors">AI 자기소개서</Link>
        <Link to="/chat-rooms" className="hover:text-black transition-colors">채팅</Link>
        <Link to="/mypage" className="hover:text-black transition-colors">마이페이지</Link>
      </div>

      {/* Right: Login Info */}
      <div className="hidden md:flex items-center gap-2">
        <Link to="/login" className="text-sm text-gray-500 hover:text-black transition-colors">로그인이 필요합니다.</Link>
        <div className="bg-[#A04545] text-white text-[10px] px-1.5 py-0.5 rounded-sm relative shadow-sm">
          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-[#A04545]"></div>
          Welcome!
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {isMenuOpen && (
        <div className="absolute top-16 left-0 w-full bg-white border-b border-gray-100 shadow-lg md:hidden flex flex-col p-4 space-y-4">
          <Link to="/" className="text-sm font-medium text-gray-700 hover:text-black" onClick={() => setIsMenuOpen(false)}>HOME</Link>
          <Link to="/job-postings" className="text-sm font-medium text-gray-700 hover:text-black" onClick={() => setIsMenuOpen(false)}>공고</Link>
          <Link to="/ai-reports" className="text-sm font-medium text-gray-700 hover:text-black" onClick={() => setIsMenuOpen(false)}>AI 분석 리포트</Link>
          <Link to="/cover-letters" className="text-sm font-medium text-gray-700 hover:text-black" onClick={() => setIsMenuOpen(false)}>AI 자기소개서</Link>
          <Link to="/chat-rooms" className="text-sm font-medium text-gray-700 hover:text-black" onClick={() => setIsMenuOpen(false)}>채팅</Link>
          <Link to="/mypage" className="text-sm font-medium text-gray-700 hover:text-black" onClick={() => setIsMenuOpen(false)}>마이페이지</Link>
          <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
            <Link to="/login" className="text-sm text-gray-500 hover:text-black" onClick={() => setIsMenuOpen(false)}>로그인이 필요합니다.</Link>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
