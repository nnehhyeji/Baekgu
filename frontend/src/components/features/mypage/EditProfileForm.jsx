import React, { useState } from 'react';

const EditProfileForm = () => {
    // 임시 상태 관리
    const [nickname, setNickname] = useState('nneh');
    const [affiliation, setAffiliation] = useState('기입하렴 알아서');
    const [intro, setIntro] = useState('내 소개 수정');
    const [email, setEmail] = useState('hyejiyang214@gmail.com');
    const [password, setPassword] = useState('');
    const [gitUrl, setGitUrl] = useState('https://github.com/nnehhyeji');
    const [phone, setPhone] = useState('010 - 1234 - 5678');

    return (
        <div className="w-full bg-white p-4">
            {/* 기본 정보 섹션 */}
            <div className="mb-12 border border-gray-100 rounded-lg p-8 shadow-sm">
                <h2 className="text-2xl font-bold text-gray-900 mb-8">기본 정보</h2>

                <div className="space-y-6">
                    {/* 닉네임 */}
                    <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-8">
                        <label className="w-32 text-gray-500 font-medium">닉네임 <span className="text-orange-400">*</span></label>
                        <div className="flex-1 flex gap-2">
                            <div className="relative w-full">
                                <input
                                    type="text"
                                    value={nickname}
                                    onChange={(e) => setNickname(e.target.value)}
                                    className="w-full border border-gray-300 rounded px-4 py-3 focus:outline-none focus:border-gray-500 text-gray-700 font-bold"
                                />
                                <button className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-[#A3B18A] text-white text-xs px-3 py-1.5 rounded-full hover:bg-[#8F9E75] transition-colors">
                                    중복 확인
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* 소속 */}
                    <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-8">
                        <label className="w-32 text-gray-500 font-medium">소속 <span className="text-orange-400">*</span></label>
                        <input
                            type="text"
                            value={affiliation}
                            onChange={(e) => setAffiliation(e.target.value)}
                            className="flex-1 border border-gray-300 rounded px-4 py-3 focus:outline-none focus:border-gray-500 text-gray-600"
                        />
                    </div>

                    {/* 소개 */}
                    <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-8">
                        <label className="w-32 text-gray-500 font-medium">소개 <span className="text-orange-400">*</span></label>
                        <input
                            type="text"
                            value={intro}
                            onChange={(e) => setIntro(e.target.value)}
                            className="flex-1 border border-gray-300 rounded px-4 py-3 focus:outline-none focus:border-gray-500 text-gray-600"
                        />
                    </div>
                </div>
            </div>

            {/* 계정 관리 섹션 */}
            <div className="mb-12 border border-gray-100 rounded-lg p-8 shadow-sm">
                <div className="mb-8">
                    <h2 className="text-2xl font-bold text-gray-900 mb-1">계정 관리</h2>
                    <p className="text-sm text-gray-500">개인 정보 또는 계정 유형을 변경합니다.</p>
                </div>

                <div className="space-y-8">
                    <h3 className="font-bold text-lg text-gray-800">내 계정</h3>

                    <div className="space-y-6">
                        {/* 이메일 */}
                        <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-8">
                            <label className="w-32 text-gray-500 font-medium">이메일 <span className="text-orange-400">*</span></label>
                            <input
                                type="text"
                                value={email}
                                readOnly
                                className="flex-1 border border-gray-300 rounded px-4 py-3 bg-gray-50 text-gray-500 underline decoration-gray-400 underline-offset-4"
                            />
                        </div>

                        {/* 비밀번호 */}
                        <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-8">
                            <label className="w-32 text-gray-500 font-medium">비밀번호 <span className="text-orange-400">*</span></label>
                            <div className="flex-1 flex gap-2 relative">
                                <input
                                    type="password"
                                    value="password1234"
                                    readOnly
                                    className="w-full border border-gray-300 rounded px-4 py-3 focus:outline-none text-gray-600"
                                />
                                <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center gap-2">
                                    <button className="text-gray-400 p-1 hover:text-gray-600">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></svg>
                                    </button>
                                    <button className="bg-gray-100 text-gray-600 text-xs px-3 py-1.5 rounded hover:bg-gray-200 transition-colors">
                                        변경
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* git 연동 확인 */}
                        <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-8">
                            <label className="w-32 text-gray-500 font-medium">git 연동 확인 <span className="text-orange-400">*</span></label>
                            <input
                                type="text"
                                value={gitUrl}
                                readOnly
                                className="flex-1 border border-gray-300 rounded px-4 py-3 bg-gray-100 text-gray-400"
                            />
                        </div>

                        {/* 휴대폰 번호 */}
                        <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-8">
                            <label className="w-32 text-gray-500 font-medium">휴대폰번호 <span className="text-orange-400">*</span></label>
                            <input
                                type="text"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                className="flex-1 border border-gray-300 rounded px-4 py-3 focus:outline-none focus:border-gray-500 text-gray-600"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* 하단 버튼 */}
            <div className="flex justify-center mt-12 mb-12">
                <button className="bg-[#C8C2BC] text-white px-12 py-3 rounded-full hover:bg-[#B0AAA4] transition-colors flex items-center gap-2 font-medium">
                    저장하기
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h13M12 5l7 7-7 7" /></svg>
                </button>
            </div>
        </div>
    );
};

export default EditProfileForm;
