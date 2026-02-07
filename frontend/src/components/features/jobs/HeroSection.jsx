import React from 'react';

const HeroSection = ({ user }) => {
    return (
        <div className="w-full bg-black flex justify-center items-center overflow-hidden mt-8 mb-4">
            <style>{`
                @keyframes popIn {
                    0% { opacity: 0; transform: scale(0.5); }
                    70% { opacity: 1; transform: scale(1.1); }
                    100% { opacity: 1; transform: scale(1); }
                }
                @keyframes slideRight {
                    0% { transform: translateX(-400px); opacity: 0; }
                    50% { opacity: 1; }
                    100% { transform: translateX(0); opacity: 1; }
                }
            `}</style>

            {/* 
                기준 해상도 1440px에 맞춘 컨테이너.
                화면이 작아지면 스크롤이 생기는 대신 scale로 줄어들게 하거나, 
                단순히 넘치는 부분은 잘리도록 처리 (사용자 요청 디자인 우선)
            */}
            <div className="relative w-[1440px] h-[430px] shrink-0 origin-top transform md:scale-[0.8] sm:scale-[0.5] scale-[0.35]">

                {/* SVG Filters for Noise Effect */}
                <svg style={{ position: 'absolute', width: 0, height: 0 }}>
                    <filter id="noiseFilter">
                        <feTurbulence type="fractalNoise" baseFrequency="0.6" stitchTiles="stitch" />
                        <feColorMatrix type="saturate" values="0" />
                    </filter>
                </svg>

                {/* Elements are layered by z-index appropriately */}


                {/* Group 153: 가운데 있는 원 (고리 형태) - 뒤쪽 레이어 */}
                <img
                    src="/onetong.svg"
                    alt="Background Ring Back"
                    style={{
                        position: 'absolute',
                        width: '290px',
                        height: '411px',
                        left: '559px',
                        top: '30px',
                        zIndex: 0
                    }}
                />

                {/* Group 154: 말풍선 (SVG 구현 - Kakao Style) */}
                <div
                    style={{
                        position: 'absolute',
                        width: '565px',
                        height: '140px', // 꼬리 포함 높이 확보
                        left: '217px',
                        top: '152px', // 꼬리 때문에 조금 위로 조정 (172px -> 152px)
                        zIndex: 5, // 말풍선을 뒤쪽 원통(z=0)보다 앞, 앞쪽 원통 오버레이(z=20)보다 뒤로 배치
                        animation: 'slideRight 1s cubic-bezier(0.25, 1, 0.5, 1) both',
                        animationDelay: '0.2s',
                        maskImage: 'linear-gradient(to right, black 93%, transparent 100%)',
                        WebkitMaskImage: 'linear-gradient(to right, black 80%, transparent 100%)'
                    }}
                >
                    {/* SVG Bubble Background */}
                    <svg
                        width="100%"
                        height="100%"
                        viewBox="-20 -20 585 138"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        style={{ overflow: 'visible' }}
                    >
                        <defs>
                            <linearGradient id="bubbleGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                                <stop offset="0%" stopColor="#FFFFFF" />
                                <stop offset="100%" stopColor="#F2F2F2" />
                            </linearGradient>
                        </defs>
                        <path
                            d="M60 0 H505 C538.137 0 565 26.8629 565 60 V58 C565 91.1371 538.137 118 505 118 H60 C26.8629 118 0 91.1371 0 58 V60 C0 35 15 15 35 5 L 10 -15 L 60 0 Z"
                            fill="url(#bubbleGrad)"
                        />
                    </svg>

                    {/* Text Content */}
                    <div className="absolute inset-0 flex items-center justify-center pt-4 pl-4 pr-12">
                        <h1 className="text-black font-extrabold text-[40px] leading-tight tracking-tight">
                            {user && user.userRole !== 'USER' ? 'AI가 알려주는 추천 공고' : '현재 채용 중인 공고'}
                        </h1>
                    </div>
                </div>

                {/* Ellipse 421 (Pink Dot) - 제일 뒤쪽 장식? 좌표상으로는 E(419) 옆 */}
                <div
                    style={{
                        position: 'absolute',
                        width: '105px',
                        height: '105px',
                        left: '1081px',
                        top: '161px',
                        background: '#FEA9FE',
                        borderRadius: '50%',
                        zIndex: 1,
                        overflow: 'hidden', // 노이즈 넘침 방지
                        animation: 'popIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both',
                        animationDelay: '1.0s'
                    }}
                >
                    {/* Noise Overlay */}
                    <div style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: '50%',
                        opacity: 0.4,
                        filter: 'url(#noiseFilter)',
                        mixBlendMode: 'overlay'
                    }} />
                </div>

                {/* Ellipse 419 (Background for E) - 가장 큼 */}
                <div
                    style={{
                        position: 'absolute',
                        width: '200px',
                        height: '200px',
                        left: '895px',
                        top: '138px',
                        background: 'linear-gradient(153.66deg, #F6F53C 8.36%, #F6C59B 51.2%, #F698F4 91.64%)',
                        borderRadius: '50%',
                        zIndex: 2,
                        boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
                        overflow: 'hidden', // 노이즈 넘침 방지
                        animation: 'popIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both',
                        animationDelay: '1.0s'
                    }}
                >
                    <div style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: '50%',
                        opacity: 0.4,
                        filter: 'url(#noiseFilter)',
                        mixBlendMode: 'overlay'
                    }} />
                </div>

                {/* Ellipse 418 (Background for N) */}
                <div
                    style={{
                        position: 'absolute',
                        width: '160px',
                        height: '159px',
                        left: '823px',
                        top: '239px',
                        background: 'linear-gradient(163.36deg, #FEF842 8.07%, #E5FA55 48.79%, #AFF05A 91.93%)',
                        borderRadius: '50%',
                        zIndex: 3,
                        boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
                        overflow: 'hidden', // 노이즈 넘침 방지
                        animation: 'popIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both',
                        animationDelay: '0.8s'
                    }}
                >
                    <div style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: '50%',
                        opacity: 0.4,
                        filter: 'url(#noiseFilter)',
                        mixBlendMode: 'overlay'
                    }} />
                </div>

                {/* Ellipse 422 (Background for W) */}
                <div
                    style={{
                        position: 'absolute',
                        width: '160px',
                        height: '160px',
                        left: '1026px',
                        top: '281px',
                        background: 'linear-gradient(163.36deg, #FEF842 8.07%, #9FD876 55.65%, #57BF9E 91.93%)',
                        borderRadius: '50%',
                        zIndex: 4,
                        boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
                        overflow: 'hidden', // 노이즈 넘침 방지
                        animation: 'popIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both',
                        animationDelay: '1.2s'
                    }}
                >
                    <div style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: '50%',
                        opacity: 0.4,
                        filter: 'url(#noiseFilter)',
                        mixBlendMode: 'overlay'
                    }} />
                </div>

                {/* Text E */}
                <div
                    style={{
                        position: 'absolute',
                        width: '56px',
                        height: '109px',
                        left: '967px',
                        top: '182px',
                        fontFamily: 'Inter, sans-serif',
                        fontStyle: 'normal',
                        fontWeight: 800,
                        fontSize: '90px',
                        lineHeight: '109px',
                        display: 'flex',
                        alignItems: 'center',
                        textAlign: 'center',
                        color: '#000000',
                        zIndex: 12,
                        animation: 'popIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both',
                        animationDelay: '1.0s'
                    }}
                >
                    E
                </div>

                {/* Text N */}
                <div
                    style={{
                        position: 'absolute',
                        width: '52px',
                        height: '85px',
                        left: '877px',
                        top: '276px',
                        fontFamily: 'Inter, sans-serif',
                        fontStyle: 'normal',
                        fontWeight: 800,
                        fontSize: '70px',
                        lineHeight: '85px',
                        display: 'flex',
                        alignItems: 'center',
                        textAlign: 'center',
                        color: '#000000',
                        zIndex: 13,
                        animation: 'popIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both',
                        animationDelay: '0.8s'
                    }}
                >
                    N
                </div>

                {/* Text W */}
                <div
                    style={{
                        position: 'absolute',
                        width: '64px',
                        height: '73px',
                        left: '1074px',
                        top: '325px',
                        fontFamily: 'Inter, sans-serif',
                        fontStyle: 'normal',
                        fontWeight: 800,
                        fontSize: '60px',
                        lineHeight: '73px',
                        display: 'flex',
                        alignItems: 'center',
                        textAlign: 'center',
                        color: '#000000',
                        zIndex: 14,
                        animation: 'popIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both',
                        animationDelay: '1.2s'
                    }}
                >
                    W
                </div>

            </div>
        </div>
    );
};

export default HeroSection;
