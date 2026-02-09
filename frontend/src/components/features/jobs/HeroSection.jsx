import React, { useEffect, useState, useRef } from 'react';

// Design Constants defined to avoid magic numbers scattered in JSX
// Figma coordinates are preserved for precise implementation
const DESIGN_CONSTANTS = {
    ringBack: {
        position: 'absolute', width: '290px', height: '411px', left: '559px', top: '30px', zIndex: 0
    },
    bubble: {
        position: 'absolute', width: '565px', height: '140px', left: '217px', top: '152px', zIndex: 5,
        maskImage: 'linear-gradient(to right, black 93%, transparent 100%)',
        WebkitMaskImage: 'linear-gradient(to right, black 80%, transparent 100%)'
    },
    pinkDot: {
        position: 'absolute', width: '105px', height: '105px', left: '1081px', top: '161px',
        background: '#FEA9FE', borderRadius: '50%', zIndex: 1
    },
    ellipseE: {
        position: 'absolute', width: '200px', height: '200px', left: '895px', top: '138px',
        background: 'linear-gradient(153.66deg, #F6F53C 8.36%, #F6C59B 51.2%, #F698F4 91.64%)',
        borderRadius: '50%', zIndex: 2, boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
    },
    ellipseN: {
        position: 'absolute', width: '160px', height: '159px', left: '823px', top: '239px',
        background: 'linear-gradient(163.36deg, #FEF842 8.07%, #E5FA55 48.79%, #AFF05A 91.93%)',
        borderRadius: '50%', zIndex: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
    },
    ellipseW: {
        position: 'absolute', width: '160px', height: '160px', left: '1026px', top: '281px',
        background: 'linear-gradient(163.36deg, #FEF842 8.07%, #9FD876 55.65%, #57BF9E 91.93%)',
        borderRadius: '50%', zIndex: 4, boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
    },
    textE: {
        position: 'absolute', width: '56px', height: '109px', left: '967px', top: '182px',
        fontFamily: 'Inter, sans-serif', fontWeight: 800, fontSize: '90px', lineHeight: '109px',
        color: '#000000', zIndex: 12
    },
    textN: {
        position: 'absolute', width: '52px', height: '85px', left: '877px', top: '276px',
        fontFamily: 'Inter, sans-serif', fontWeight: 800, fontSize: '70px', lineHeight: '85px',
        color: '#000000', zIndex: 13
    },
    textW: {
        position: 'absolute', width: '64px', height: '73px', left: '1074px', top: '325px',
        fontFamily: 'Inter, sans-serif', fontWeight: 800, fontSize: '60px', lineHeight: '73px',
        color: '#000000', zIndex: 14
    }
};

const HeroSection = ({ user }) => {
    // Intersection Observer implementation for scroll-triggered animations
    const [isVisible, setIsVisible] = useState(false);
    const sectionRef = useRef(null);

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                    observer.disconnect(); // Trigger only once
                }
            },
            { threshold: 0.2 } // Trigger when 20% of the element is visible
        );

        if (sectionRef.current) {
            observer.observe(sectionRef.current);
        }

        return () => observer.disconnect();
    }, []);

    // Animation styles based on visibility
    const getAnimation = (animName, delay) => {
        return isVisible ? {
            animation: `${animName} cubic-bezier(0.34, 1.56, 0.64, 1) both`, // Duration is set in @keyframes or here. Let's incorporate it.
            // slideRight uses 1s, popIn uses 0.5s in original code
            animationDuration: animName === 'slideRight' ? '1s' : '0.5s',
            animationDelay: delay
        } : { opacity: 0 }; // Hide initially
    };

    return (
        <div
            ref={sectionRef}
            className="w-full bg-black flex justify-center items-center overflow-hidden mt-8 mb-4"
        >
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
                [Architecture Note]
                Reason for using fixed dimensions (1440px) and scale transformation:
                1. To strictly adhere to the Figma design coordinates for complex overlapping elements.
                2. To reduce implementation time for highly detailed artistic layouts.
                3. The container scales down for smaller screens while preserving the exact layout proportions.
            */}
            <div className="relative w-[1440px] h-[430px] shrink-0 origin-top transform md:scale-[0.8] sm:scale-[0.5] scale-[0.45]">

                {/* SVG Filters for Noise Effect */}
                <svg style={{ position: 'absolute', width: 0, height: 0 }}>
                    <filter id="noiseFilter">
                        <feTurbulence type="fractalNoise" baseFrequency="0.6" stitchTiles="stitch" />
                        <feColorMatrix type="saturate" values="0" />
                    </filter>
                </svg>

                {/* Group 153: Background Ring Back */}
                <img
                    src="/onetong.svg"
                    alt="Background Ring Back"
                    style={DESIGN_CONSTANTS.ringBack}
                />

                {/* Group 154: Speech Bubble */}
                <div
                    style={{
                        ...DESIGN_CONSTANTS.bubble,
                        ...getAnimation('slideRight', '0.2s')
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

                {/* Ellipse 421 (Pink Dot) */}
                <div
                    style={{
                        ...DESIGN_CONSTANTS.pinkDot,
                        overflow: 'hidden',
                        ...getAnimation('popIn', '1.0s')
                    }}
                >
                    <div style={{
                        position: 'absolute', inset: 0, borderRadius: '50%',
                        opacity: 0.4, filter: 'url(#noiseFilter)', mixBlendMode: 'overlay'
                    }} />
                </div>

                {/* Ellipse 419 (Background for E) */}
                <div
                    style={{
                        ...DESIGN_CONSTANTS.ellipseE,
                        overflow: 'hidden',
                        ...getAnimation('popIn', '1.0s')
                    }}
                >
                    <div style={{
                        position: 'absolute', inset: 0, borderRadius: '50%',
                        opacity: 0.4, filter: 'url(#noiseFilter)', mixBlendMode: 'overlay'
                    }} />
                </div>

                {/* Ellipse 418 (Background for N) */}
                <div
                    style={{
                        ...DESIGN_CONSTANTS.ellipseN,
                        overflow: 'hidden',
                        ...getAnimation('popIn', '0.8s')
                    }}
                >
                    <div style={{
                        position: 'absolute', inset: 0, borderRadius: '50%',
                        opacity: 0.4, filter: 'url(#noiseFilter)', mixBlendMode: 'overlay'
                    }} />
                </div>

                {/* Ellipse 422 (Background for W) */}
                <div
                    style={{
                        ...DESIGN_CONSTANTS.ellipseW,
                        overflow: 'hidden',
                        ...getAnimation('popIn', '1.2s')
                    }}
                >
                    <div style={{
                        position: 'absolute', inset: 0, borderRadius: '50%',
                        opacity: 0.4, filter: 'url(#noiseFilter)', mixBlendMode: 'overlay'
                    }} />
                </div>

                {/* Text E */}
                <div
                    style={{
                        ...DESIGN_CONSTANTS.textE,
                        display: 'flex', alignItems: 'center', textAlign: 'center',
                        ...getAnimation('popIn', '1.0s')
                    }}
                >
                    E
                </div>

                {/* Text N */}
                <div
                    style={{
                        ...DESIGN_CONSTANTS.textN,
                        display: 'flex', alignItems: 'center', textAlign: 'center',
                        ...getAnimation('popIn', '0.8s')
                    }}
                >
                    N
                </div>

                {/* Text W */}
                <div
                    style={{
                        ...DESIGN_CONSTANTS.textW,
                        display: 'flex', alignItems: 'center', textAlign: 'center',
                        ...getAnimation('popIn', '1.2s')
                    }}
                >
                    W
                </div>

            </div>
        </div>
    );
};

export default HeroSection;
