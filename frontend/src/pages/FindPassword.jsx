import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { Link, useNavigate } from 'react-router-dom';
import { GitBranch, FileText, MessageCircle, Heart, Layers } from 'lucide-react';
import InputGroup from '../components/common/InputGroup';
import Button from '../components/common/Button';
import { sendTempPassword } from '../api/userApi';
import useAuthStore from '../store/useAuthStore';

const FindPassword = () => {
    // 비밀번호 찾기 페이지 진입 시, 로그인 상태(토큰 등)가 남아있다면 정리해서 API 호출 시 401 오류 방지
    React.useEffect(() => {
        useAuthStore.getState().logout();
    }, []);

    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [isSent, setIsSent] = useState(false);

    const handleSend = async () => {
        if (!email) {
            toast.warning('이메일을 입력해주세요.');
            return;
        }

        try {
            await sendTempPassword(email);
            setIsSent(true);
            toast.success(`인증코드가 ${email}로 전송되었습니다.`);
        } catch (error) {
            const errorMessage = error.response?.data?.message || "가입된 이메일이 없거나 오류가 발생했습니다.";
            toast.error(errorMessage);
        }
    };

    return (
        <div className="w-full min-h-[calc(100vh-64px)] flex">
            {/* Left Panel - Decorative Design Block */}
            <div className="hidden md:block w-1/2 relative bg-black text-white min-h-[calc(100vh-64px)] overflow-hidden">
                <div className="absolute left-[64px] top-[30px] w-[600px] h-[138px] font-bold text-[50px] leading-[56px] flex flex-wrap items-center gap-0 tracking-[0.03em] text-white">
                    <span className="font-['Outfit']">F</span>
                    <span className="font-pixelify">U</span>
                    <span className="font-['Outfit']">ELIN</span>
                    <span className="font-pixelify">G</span>
                    <span className="font-['Outfit']">&nbsp;</span>
                    <span className="font-pixelify">Y</span>
                    <span className="font-['Outfit']">O</span>
                    <span className="font-pixelify">U</span>
                    <span className="font-['Outfit']">R</span>
                    <span className="basis-full"></span>
                    <span className="font-pixelify">D</span>
                    <span className="font-['Outfit']">EVEL</span>
                    <span className="font-pixelify">O</span>
                    <span className="font-['Outfit']">PER</span>
                    <span className="font-['Outfit'] ml-3">JOU</span>
                    <span className="font-pixelify">R</span>
                    <span className="font-['Outfit']">NEY</span>
                </div>

                {/* Decorative Elements Container - Centered at bottom */}
                {(() => {
                    const baseSize = 159; // 이 수치만 바꾸면 모든 요소의 크기와 위치가 비례해서 변합니다.
                    const hOffset = baseSize;
                    const vOffset = baseSize * 0.866; // 육각형 구조를 위한 높이값 (sin 60도)

                    return (
                        <div className="absolute left-1/2 -translate-x-1/2 bottom-0" style={{ width: `${baseSize * 4.5}px`, height: `${baseSize * 2.8}px` }}>

                            {/* Middle Row */}
                            {/* Ellipse 409 - Yellow with Git Branch */}
                            <div className="absolute flex items-center justify-center rounded-full bg-[#FAC871]"
                                style={{ width: `${baseSize}px`, height: `${baseSize}px`, left: `${baseSize * 0.5}px`, bottom: `${vOffset}px` }}>
                                <div style={{ width: `${baseSize * 0.61}px`, height: `${baseSize * 0.61}px` }} className="bg-black rounded-[15%] rotate-45 flex items-center justify-center">
                                    <GitBranch size={baseSize * 0.4} color="#FAC871" strokeWidth={2} className="-rotate-45" />
                                </div>
                            </div>

                            {/* Ellipse 407 - Border with Chat */}
                            <div className="absolute flex items-center justify-center rounded-full border-[3px] border-white box-border"
                                style={{ width: `${baseSize}px`, height: `${baseSize}px`, left: `${baseSize * 1.5}px`, bottom: `${vOffset}px` }}>
                                <MessageCircle size={baseSize * 0.5} color="#F37A27" strokeWidth={1.5} />
                            </div>

                            {/* Ellipse 411 - Purple with GitHub */}
                            <div className="absolute flex items-center justify-center rounded-full bg-[#C0A8E6]"
                                style={{ width: `${baseSize}px`, height: `${baseSize}px`, left: `${baseSize * 2.5}px`, bottom: `${vOffset}px` }}>
                                <div style={{ width: `${baseSize * 0.7}px`, height: `${baseSize * 0.7}px` }} className="bg-black rounded-full flex items-center justify-center">
                                    <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: `${baseSize * 0.48}px`, height: `${baseSize * 0.48}px` }} fill="#C0A8E6">
                                        <title>GitHub</title>
                                        <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                                    </svg>
                                </div>
                            </div>

                            {/* Ellipse 412 - Teal with Layers */}
                            <div className="absolute flex items-center justify-center rounded-full bg-[#4CA3AB]"
                                style={{ width: `${baseSize}px`, height: `${baseSize}px`, left: `${baseSize * 3.5}px`, bottom: `${vOffset}px` }}>
                                <Layers size={baseSize * 0.5} color="#F6E2BF" strokeWidth={1.5} />
                            </div>

                            {/* Bottom Row */}
                            {/* Ellipse 406 - Border with Chart */}
                            <div className="absolute flex items-center justify-center rounded-full border-[3px] border-white box-border"
                                style={{ width: `${baseSize}px`, height: `${baseSize}px`, left: '0px', bottom: '0px' }}>
                                <svg width={baseSize * 0.61} height={baseSize * 0.61} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <rect x="4" y="15" width="4.5" height="4.5" rx="2.25" fill="#FAC871" />
                                    <rect x="10" y="9" width="4.5" height="10.5" rx="2.25" fill="#FAC871" />
                                    <rect x="16" y="4" width="4.5" height="15.5" rx="2.25" fill="#FAC871" />
                                </svg>
                            </div>

                            {/* Ellipse 414 - Beige with Dog */}
                            <div className="absolute flex items-center justify-center rounded-full bg-[#F6E2BF] overflow-hidden"
                                style={{ width: `${baseSize}px`, height: `${baseSize}px`, left: `${baseSize}px`, bottom: '0px' }}>
                                <div style={{ width: `${baseSize * 0.61}px`, height: `${baseSize * 0.73}px`, backgroundImage: `url(/baekgu.png)`, filter: 'brightness(0)', marginTop: `${baseSize * 0.11}px` }} className="bg-cover bg-center" />
                            </div>

                            {/* Ellipse 408 - Border with Heart */}
                            <div className="absolute flex items-center justify-center rounded-full border-[3px] border-white box-border"
                                style={{ width: `${baseSize}px`, height: `${baseSize}px`, left: `${baseSize * 2}px`, bottom: '0px' }}>
                                <Heart size={baseSize * 0.52} color="#C0A8E6" strokeWidth={1.5} />
                            </div>

                            {/* Ellipse 413 - Orange with Bot/Face */}
                            <div className="absolute flex items-center justify-center rounded-full bg-[#F37A27]"
                                style={{ width: `${baseSize}px`, height: `${baseSize}px`, left: `${baseSize * 3}px`, bottom: '0px' }}>
                                <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ width: `${baseSize * 0.7}px`, height: `${baseSize * 0.7}px` }} fill="black">
                                    <title>GitHub Copilot</title>
                                    <path d="M23.922 16.997C23.061 18.492 18.063 22.02 12 22.02 5.937 22.02.939 18.492.078 16.997A.641.641 0 0 1 0 16.741v-2.869a.883.883 0 0 1 .053-.22c.372-.935 1.347-2.292 2.605-2.656.167-.429.414-1.055.644-1.517a10.098 10.098 0 0 1-.052-1.086c0-1.331.282-2.499 1.132-3.368.397-.406.89-.717 1.474-.952C7.255 2.937 9.248 1.98 11.978 1.98c2.731 0 4.767.957 6.166 2.093.584.235 1.077.546 1.474.952.85.869 1.132 2.037 1.132 3.368 0 .368-.014.733-.052 1.086.23.462.477 1.088.644 1.517 1.258.364 2.233 1.721 2.605 2.656a.841.841 0 0 1 .053.22v2.869a.641.641 0 0 1-.078.256Zm-11.75-5.992h-.344a4.359 4.359 0 0 1-.355.508c-.77.947-1.918 1.492-3.508 1.492-1.725 0-2.989-.359-3.782-1.259a2.137 2.137 0 0 1-.085-.104L4 11.746v6.585c1.435.779 4.514 2.179 8 2.179 3.486 0 6.565-1.4 8-2.179v-6.585l-.098-.104s-.033.045-.085.104c-.793.9-2.057 1.259-3.782 1.259-1.59 0-2.738-.545-3.508-1.492a4.359 4.359 0 0 1-.355-.508Zm2.328 3.25c.549 0 1 .451 1 1v2c0 .549-.451 1-1 1-.549 0-1-.451-1-1v-2c0-.549.451-1 1-1Zm-5 0c.549 0 1 .451 1 1v2c0 .549-.451 1-1 1-.549 0-1-.451-1-1v-2c0-.549.451-1 1-1Zm3.313-6.185c.136 1.057.403 1.913.878 2.497.442.544 1.134.938 2.344.938 1.573 0 2.292-.337 2.657-.751.384-.435.558-1.15.558-2.361 0-1.14-.243-1.847-.705-2.319-.477-.488-1.319-.862-2.824-1.025-1.487-.161-2.192.138-2.533.529-.269.307-.437.808-.438 1.578v.021c0 .265.021.562.063.893Zm-1.626 0c.042-.331.063-.628.063-.894v-.02c-.001-.77-.169-1.271-.438-1.578-.341-.391-1.046-.69-2.533-.529-1.505.163-2.347.537-2.824 1.025-.462.472-.705 1.179-.705 2.319 0 1.211.175 1.926.558 2.361.365.414 1.084.751 2.657.751 1.21 0 1.902-.394 2.344-.938.475-.584.742-1.44.878-2.497Z" />
                                </svg>
                            </div>
                        </div>
                    );
                })()}
            </div>

            {/* Right Panel - FindPassword Content */}
            <div className="right-panel w-full md:w-1/2 flex items-center justify-center bg-white px-6 py-10 overflow-y-auto">
                <div className="w-full max-w-[600px] flex flex-col items-center gap-8">
                    {/* 헤더 영역 (안내 문구) */}
                    {isSent ? (
                        <div className="w-full bg-[#C2BAB5]/[0.08] border-l-4 border-[#C2BAB5] p-6 text-center mb-4">
                            <h2 className="text-xl font-bold text-gray-800 mb-1">비밀번호 찾기</h2>
                            <p className="text-sm text-gray-500">
                                <span className="font-bold">{email}</span>으로 임시 비밀번호를 전송했습니다.
                            </p>
                        </div>
                    ) : (
                        <div className="w-full bg-[#C2BAB5]/[0.08] border-l-4 border-[#C2BAB5] p-6 text-center mb-4">
                            <h2 className="text-xl font-bold text-gray-800 mb-1">비밀번호 찾기</h2>
                            <p className="text-sm text-gray-500">
                                가입하신 이메일을 입력하시면 임시 비밀번호를 보내드립니다.
                            </p>
                        </div>
                    )}

                    {/* 폼 영역 (입력 필드 및 버튼) */}
                    <div className="w-full space-y-6">
                        <div className="space-y-4">
                            <InputGroup
                                label="이메일"
                                placeholder="이메일을 입력해주세요"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                buttonText="임시 비밀번호 받기"
                                onButtonClick={handleSend}
                                buttonClassName="text-white bg-[#9FAA7C] hover:bg-[#8F996F]"
                            />

                            {/* 재전송 링크 - 전송 후에만 노출됨 */}
                            {isSent && (
                                <div className="flex items-center gap-1 text-xs text-gray-500">
                                    <span>임시 비밀번호를 받지 못하셨나요?</span>
                                    <button
                                        onClick={handleSend}
                                        className="text-blue-500 hover:underline font-medium"
                                    >
                                        재전송
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* 로그인 버튼 */}
                        <div className="flex flex-col gap-3">
                            <Button
                                variant="primary"
                                className="!bg-[#C2BAB5] !text-white hover:!bg-[#AFA8A3] shadow-none"
                                onClick={() => navigate('/login')}
                            >
                                로그인
                            </Button>
                            <div className="flex justify-center text-xs text-[#A5A5A5]">
                                <Link to="/signup" className="hover:underline">회원가입</Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default FindPassword;
