import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dog } from 'lucide-react';

// [안내] 실제 디자인 시안의 강아지 이미지를 사용하려면:
// 1. frontend/src/assets 폴더에 'loading-dog.png' 파일을 넣어주세요.
// 2. 아래 import 문을 주석 해제하고, Dog 컴포넌트 대신 img 태그를 사용하시면 됩니다.
// import dogImg from '../assets/loading-dog.png';

// 애니메이션 설정 상수 (유지보수성 향상)
// 애니메이션 설정 상수
const ANIMATION_DURATION = 10000; // 10초 (부드러운 움직임 복구)
const INTERVAL_MS = 50;           // 0.05초마다 업데이트
const TOTAL_STEPS = ANIMATION_DURATION / INTERVAL_MS;
const INCREMENT = 100 / TOTAL_STEPS; // 100%를 10초 동안 채움

const AiAnalysisLoading = () => {
    const navigate = useNavigate();
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        document.body.classList.add('light-navbar');
        const interval = setInterval(() => {
            setProgress((prev) => {
                const next = prev + INCREMENT;
                if (next >= 100) {
                    return 0; // 1분 경과 시(100% 도달 시) 다시 0부터 시작
                }
                return next;
            });
        }, INTERVAL_MS);

        return () => {
            document.body.classList.remove('light-navbar');
            clearInterval(interval);
        };
    }, []);

    const displayProgress = Math.round(progress);

    return (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F5F5F5]">
            {/* 로딩 컨텐츠 박스 */}
            <div className="w-[80vw] max-w-[600px] relative">

                {/* 1. 이동하는 강아지 영역 (게이지 바 바로 위) */}
                <div
                    className="absolute -top-14 transition-all duration-100 ease-linear"
                    style={{
                        left: `${displayProgress}%`,
                        transform: `translateX(-50%)`
                    }}
                >
                    <div className="relative flex flex-col items-center">
                        {/* 말풍선 아이콘 (생각하는 모습) */}
                        <div className="absolute -top-5 -right-3 animate-bounce">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" stroke="gray" strokeWidth="2" fill="#F5F5F5" />
                                <text x="12" y="14" fontSize="12" textAnchor="middle" fill="gray">?</text>
                            </svg>
                        </div>

                        {/* 강아지 아이콘 (이미지로 교체 시 img 태그 사용) */}
                        <Dog size={48} className="text-gray-800" strokeWidth={1.5} />

                        {/* 이미지 사용 시 아래 코드 사용 */}
                        {/* <img src={dogImg} alt="analyzing dog" className="w-16 h-16 object-contain" /> */}
                    </div>
                </div>

                {/* 2. 게이지 바 */}
                <div className="w-full h-4 bg-gray-100 rounded-full overflow-hidden relative shadow-inner">
                    <div
                        className="h-full bg-[#9FAA7C] rounded-full transition-all duration-100 ease-linear"
                        style={{ width: `${displayProgress}%` }}
                    ></div>
                </div>

                {/* 3. 안내 문구 */}
                <div className="mt-12 text-center">
                    <h2 className="text-2xl font-medium text-gray-800 mb-2">
                        선택한 레포지토리를 분석중입니다.
                    </h2>
                    <p className="text-gray-500">
                        분석에는 최대 5~10분 정도 소요될 수 있습니다.<br />
                        잠시 후 다시 접속해 확인해주세요.
                    </p>
                    <button
                        onClick={() => navigate('/ai-reports')}
                        className="mt-8 text-sm text-gray-400 hover:text-gray-600 transition-colors flex items-center justify-center gap-1 mb-4 mx-auto"
                    >
                        <span>←</span>
                        <span className="hover:underline underline-offset-4">목록으로 돌아가기</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AiAnalysisLoading;
