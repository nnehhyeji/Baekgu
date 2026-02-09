import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import useModalStore from '../store/useModalStore';
import JobCard from '../components/features/jobs/JobCard';
import JobDetailModal from '../components/features/jobs/JobDetailModal';
import jobDetailImg from '../assets/job_detail_example.png';
import { getRecommendedJobs } from '../api/aiApi';
import { searchJobPostings } from '../api/jobApi';
import { convertCompanyType, convertCareerType } from '../utils/jobUtils';

import DeadlineCard from '../components/features/jobs/DeadlineCard';
import dotDog from '../assets/images/dotdog.svg';
import { Z_INDEX } from '../constants/zIndex';
import useAuthStore from '../store/useAuthStore';

const BADGES = [
    { l: 572, t: 630, tech: 'PyCharm', c: '000000' },
    { l: 308, t: 735, tech: 'Git', c: 'F05032' },
    { l: 503, t: 629, tech: 'React', c: '61DAFB' },
    { l: 836, t: 661, tech: 'TypeScript', c: '3178C6' },
    { l: 550, t: 708, tech: 'Node.js', c: '339933' },
    { l: 432, t: 681, tech: 'Next.js', c: '000000' },
    { l: 601, t: 671, tech: 'Docker', c: '2496ED' },
    { l: 493, t: 745, tech: 'Python', c: '3776AB' },
    { l: 706, t: 623, tech: 'Go', c: '00ADD8' },
    { l: 779, t: 627, tech: 'Vercel', c: '000000' },
    { l: 811, t: 647, tech: 'AWS', c: '232F3E' },
    { l: 714, t: 627, tech: 'Flutter', c: '02569B' },
    { l: 713, t: 609, tech: 'MongoDB', c: '47A248' },
    { l: 817, t: 641, tech: 'Django', c: '092E20' },
    { l: 611, t: 639, tech: 'Linux', c: 'FCC624' },
    { l: 773, t: 629, tech: 'HTML5', c: 'E34F26' },
    { l: 762, t: 623, tech: 'CSS3', c: '1572B6' },
    { l: 709, t: 611, tech: 'Sass', c: 'CC6699' },
    { l: 724, t: 629, tech: 'Vue.js', c: '4FC08D' },
    { l: 756, t: 617, tech: 'Angular', c: 'DD0031' },
    { l: 644, t: 671, tech: 'Java', c: '007396' },
    { l: 506, t: 671, tech: 'MySQL', c: '4479A1' },
    { l: 333, t: 631, tech: 'Redis', c: 'DC382D' },
    { l: 451, t: 500, tech: 'Kubernetes', c: '326CE5' },
    { l: 411, t: 548, tech: 'Redux', c: '764ABC' },
    { l: 367, t: 574, tech: 'Webpack', c: '8DD6F9' },
    { l: 399, t: 487, tech: 'Babel', c: 'F9DC3E' },
    { l: 639, t: 651, tech: 'GraphQL', c: 'E10098' },
    { l: 408, t: 603, tech: 'Tailwind', c: '06B6D4' },
    { l: 554, t: 651, tech: 'Bootstrap', c: '7952B3' },
    { l: 816, t: 599, tech: 'Jest', c: 'C21325' },
    { l: 317, t: 718, tech: 'Playwright', c: '2EAD33' },
    { l: 183, t: 698, tech: 'Bitbucket', c: '0052CC' },
    { l: 268, t: 629, tech: 'GitLab', c: 'FC6D26' },
    { l: 280, t: 629, tech: 'GitHub', c: '181717' },
    { l: 446, t: 537, tech: 'NPM', c: 'CB3837' },
    { l: 395, t: 578, tech: 'Yarn', c: '2C8EBB' },
    { l: 660, t: 659, tech: 'ESLint', c: '4B32C3' },
    { l: 823, t: 619, tech: 'Prettier', c: 'F7B93E' },
    { l: 747, t: 649, tech: 'Postman', c: 'FF6C37' },
    { l: 713, t: 609, tech: 'Figma', c: 'F24E1E' },
    { l: 375, t: 609, tech: 'Canva', c: '00C4CC' },
    { l: 324, t: 661, tech: 'Notion', c: '000000' },
    { l: 644, t: 755, tech: 'Slack', c: '4A154B' },
    { l: 353, t: 772, tech: 'Zoom', c: '2D8CFF' },
    { l: 220, t: 740, tech: 'Spring', c: '6DB33F' },
];

const Home = () => {
    const { user, isAuthenticated } = useAuthStore();
    const { openConfirm } = useModalStore();
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [matchedJobs, setMatchedJobs] = useState([]);
    const [deadlineJobs, setDeadlineJobs] = useState([]);
    const [selectedJob, setSelectedJob] = useState(null);
    const [heroScale, setHeroScale] = useState(1);

    // Sequential Animation States
    const [isTextMounted, setIsTextMounted] = useState(false);
    const [isDogMounted, setIsDogMounted] = useState(false);
    const [isBadgesMounted, setIsBadgesMounted] = useState(false);

    const [scrollY, setScrollY] = useState(0); // Track scroll for animations

    const section2Ref = useRef(null);
    const section3Ref = useRef(null);
    const [isVisibleSection2, setIsVisibleSection2] = useState(false);
    const [isVisibleSection3, setIsVisibleSection3] = useState(false);
    const navigate = useNavigate();

    const fetchDeadlineJobs = async () => {
        try {
            // [인기 공고를 지원할 마지막 기회 !]
            const response = await searchJobPostings({
                excludeEndDate: true,
                size: 60
            });

            let jobsData = [];
            if (response && response.jobPostingResponseDtos) {
                jobsData = response.jobPostingResponseDtos;
            } else if (Array.isArray(response)) {
                jobsData = response;
            }

            const now = new Date();
            const validJobs = jobsData.filter(job => {
                if (!job.endDate) return false;
                return new Date(job.endDate) > now;
            });

            validJobs.sort((a, b) => {
                const viewA = a.viewCount || 0;
                const viewB = b.viewCount || 0;
                if (viewB !== viewA) return viewB - viewA;
                return new Date(a.endDate) - new Date(b.endDate);
            });

            setDeadlineJobs(validJobs.slice(0, 10));
        } catch (error) {
            console.error("Failed to fetch deadline jobs:", error);
        }
    };

    const handleRefresh = async () => {
        if (isRefreshing) return;
        setIsRefreshing(true);
        await fetchDeadlineJobs();
        setTimeout(() => setIsRefreshing(false), 500);
    };

    const handleAnalyzeClick = () => {
        if (!isAuthenticated) {
            openConfirm({
                message: '로그인이 필요한 서비스입니다.\n로그인 페이지로 이동하시겠습니까?',
                onConfirm: () => navigate('/login')
            });
            return;
        }
        navigate('/ai-reports');
    };

    useEffect(() => {
        const fetchMatchedJobs = async () => {
            try {
                let data = null;
                try {
                    const response = await getRecommendedJobs();
                    // 응답 데이터 구조 유연하게 처리
                    const jobsData = response?.data?.jobPostings || response?.data || response;

                    if (Array.isArray(jobsData) && jobsData.length > 0) {
                        data = jobsData;
                    }
                } catch (e) {
                    console.log("맞춤 공고 조회가 불가능하여 일반 공고로 대체합니다.");
                }

                if (!data) {
                    const fallbackResponse = await searchJobPostings({ excludeEndDate: true, size: 5 });
                    if (fallbackResponse && fallbackResponse.jobPostingResponseDtos) {
                        data = fallbackResponse.jobPostingResponseDtos;
                    } else if (Array.isArray(fallbackResponse)) {
                        data = fallbackResponse;
                    }
                }

                if (Array.isArray(data)) {
                    const mappedJobs = data.slice(0, 5).map(job => ({
                        id: job.jobPostingId || job.postingId,
                        company: job.companyName,
                        title: job.recruitTitle,
                        image: job.companyImage || job.recruitImage || jobDetailImg,
                        tags: [
                            convertCompanyType(job.companyType),
                            convertCareerType(job.careerType)
                        ].filter(Boolean),
                        ...job,
                        viewCount: job.viewCount
                    }));
                    setMatchedJobs(mappedJobs);
                }

            } catch (error) {
                console.error("Failed to fetch matched jobs:", error);
            }
        };

        fetchMatchedJobs();
        fetchDeadlineJobs();
    }, []);

    useEffect(() => {
        // Sequential Entrance Animation - FASTER
        // Text(0) -> Dog(300ms) -> Badges(600ms)
        setTimeout(() => setIsTextMounted(true), 10);
        setTimeout(() => setIsDogMounted(true), 150);
        setTimeout(() => setIsBadgesMounted(true), 300);

        const handleResize = () => {
            const width = window.innerWidth;
            if (width < 1440) {
                setHeroScale(width / 1440);
            } else {
                setHeroScale(1);
            }
        };

        const handleScroll = () => {
            setScrollY(window.scrollY);
        };

        const observerOptions = {
            threshold: 0.3
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    if (entry.target === section2Ref.current) setIsVisibleSection2(true);
                    if (entry.target === section3Ref.current) setIsVisibleSection3(true);
                }
            });
        }, observerOptions);

        if (section2Ref.current) observer.observe(section2Ref.current);
        if (section3Ref.current) observer.observe(section3Ref.current);

        handleResize();
        window.addEventListener('resize', handleResize);
        window.addEventListener('scroll', handleScroll);

        return () => {
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('scroll', handleScroll);
            observer.disconnect();
        };
    }, []);

    // Badge Falling Effect - Chaotic Crumbling
    const getBadgeStyle = (idx, initialTop) => {
        // Trigger for falling - DELAYED to 200px scroll
        const triggerStart = 200;
        const speedFactor = 1.0 + (idx % 5) * 0.1;

        const absoluteTargetY = 1550;
        const maxDrop = Math.max(0, absoluteTargetY - initialTop);

        const isFalling = scrollY > triggerStart;

        // Calculate drop relative to trigger
        // Using scrollY directly (with offset) so the drop feels connected to scroll movement
        let dropDistance = isFalling ? ((scrollY - triggerStart) * 1.5 * speedFactor) : 0;

        // Cap at maxDrop
        const hasLanded = dropDistance >= maxDrop;
        if (dropDistance > maxDrop) dropDistance = maxDrop;

        // Rotation
        const randomDir = (idx % 2 === 0 ? 1 : -1);
        const rotateDeg = isFalling ? Math.min(dropDistance * 0.3, 120) * randomDir : 0;

        // Shatter Effect - Delayed Fade Out
        // MaxDrop ~ 400-600px usually.
        // We want them to stay visible until nearly the end.
        const progress = maxDrop > 0 ? dropDistance / maxDrop : 0;

        let opacity = 1;
        if (!isBadgesMounted) opacity = 0;
        // Fade out in the last 20% of the drop
        else if (progress > 0.8) opacity = 1 - ((progress - 0.8) * 5);

        // If landed, fully invisible (or almost)
        if (hasLanded) opacity = 0;

        const scale = hasLanded ? 0.3 : 1;

        const entranceDelay = `${0.03 * idx}s`;

        return {
            transform: isBadgesMounted
                ? `translateY(${dropDistance}px) rotate(${rotateDeg}deg) scale(${scale})`
                : 'translateY(20px)',
            opacity: opacity,
            transition: isFalling
                ? 'transform 0.1s linear, opacity 0.1s linear'
                : `all 0.6s ease-out ${entranceDelay}` // NO BOUNCE
        };
    };

    return (
        <div className="w-full bg-black flex flex-col items-center relative overflow-x-hidden min-h-screen selection:bg-[#DBF06D] selection:text-black">
            <style>{`
                @keyframes fadeUp {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes fadeInUp {
                    from { opacity: 0; transform: translateY(50px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}</style>

            {/* ====== Section 1: Main Visual ====== */}
            <section className="w-full bg-black relative" style={{ height: `${950 * heroScale}px`, minHeight: '400px', zIndex: Z_INDEX.HOME_VISUAL }}>
                <div
                    className="w-[1440px] absolute left-1/2 top-0"
                    style={{
                        transform: `translateX(-50%) scale(${heroScale})`,
                        transformOrigin: 'top center',
                        height: '950px'
                    }}
                >
                    {/* NEW ERA OF BAEKGU - Static Position, Sequential Entrance */}
                    <div style={{
                        position: 'absolute',
                        left: '0',
                        top: '0',
                        width: '100%',
                        height: '100%',
                        pointerEvents: 'none',
                        zIndex: 5,
                        opacity: isTextMounted ? 1 : 0,
                        transform: isTextMounted ? 'translateY(0)' : 'translateY(30px)',
                        transition: 'all 0.8s ease-out'
                    }}>
                        {/* NEW ERA OF */}
                        <div style={{
                            position: 'absolute',
                            width: '850px',
                            height: '177px',
                            left: '295px',
                            top: '70px',
                            fontFamily: "'Noto Sans', sans-serif",
                            fontStyle: 'normal',
                            fontWeight: 700,
                            fontSize: '112px',
                            lineHeight: '177px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#FFFFFF',
                            letterSpacing: '-0.02em',
                            textAlign: 'center',
                            whiteSpace: 'nowrap'
                        }}>
                            N<span style={{ fontFamily: "'Pixelify Sans', sans-serif", fontSize: '130px' }}>E</span>W E<span style={{ fontFamily: "'Pixelify Sans', sans-serif", fontSize: '130px' }}>R</span>A&nbsp;&nbsp;<span style={{ fontFamily: "'Pixelify Sans', sans-serif", fontSize: '130px' }}>O</span>F
                        </div>

                        {/* BAEKGU */}
                        <div style={{
                            position: 'absolute',
                            width: '495px',
                            height: '177px',
                            left: '473px',
                            top: '185px',
                            fontFamily: "'Noto Sans', sans-serif",
                            fontStyle: 'normal',
                            fontWeight: 700,
                            fontSize: '112px', // Reduced base size
                            lineHeight: '177px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#DBF06D',
                            letterSpacing: '-0.02em',
                            textAlign: 'center',
                            whiteSpace: 'nowrap'
                        }}>
                            B<span style={{ fontFamily: "'Pixelify Sans', sans-serif", fontSize: '130px' }}>A</span>EKG<span style={{ fontFamily: "'Pixelify Sans', sans-serif", fontSize: '130px' }}>U</span>
                        </div>
                    </div>

                    {/* Dog Image (image 117) */}
                    <div style={{
                        position: 'absolute',
                        width: '228px',
                        height: '292px',
                        left: '572.5px',
                        top: '300px',
                        zIndex: 20,
                        opacity: isDogMounted ? 1 : 0,
                        transform: isDogMounted ? 'translateY(0)' : 'translateY(30px)',
                        transition: 'all 0.8s ease-out'
                    }}>
                        <img
                            src="/baekgu.png"
                            alt="Baekgu"
                            className="w-full h-full object-contain"
                        />
                    </div>



                    {/* Tech Badges Sorted Top-Down */}
                    {[...BADGES].sort((a, b) => a.t - b.t).map((badge, idx) => {
                        const badgeStyle = getBadgeStyle(idx, badge.t);
                        return (
                            <div
                                key={idx}
                                style={{
                                    position: 'absolute',
                                    left: `${badge.l}px`,
                                    top: `${badge.t}px`,
                                    width: 'auto',
                                    height: '24px',
                                    ...badgeStyle,
                                }}
                            >
                                <img
                                    src={`https://img.shields.io/badge/${badge.tech}-${badge.c}?style=flat-square&logo=${badge.tech.toLowerCase().replace('.', '').replace(' ', '')}&logoColor=white`}
                                    alt={badge.tech}
                                    style={{ width: 'auto', height: '100%' }}
                                />
                            </div>
                        )
                    })}
                </div>

                {/* Seamless blending to bottom section */}
                {/* <div className="absolute bottom-0 left-0 w-full h-[150px] bg-gradient-to-b from-transparent to-black" /> */}
            </section>


            {/* ====== Section 2: Service Info & CTA ====== */}
            <div ref={section2Ref}
                className="w-full bg-black relative flex flex-col items-center"
                style={{
                    height: `${(1750 - 950) * heroScale}px`,
                    minHeight: '650px',
                }}>
                <div
                    className="w-[1440px] absolute left-1/2 top-0"
                    style={{
                        transform: `translateX(-50%) scale(${heroScale})`,
                        transformOrigin: 'top center',
                        height: '800px'
                    }}
                >
                    {/* Group 156: Slogan Area */}
                    <div style={{
                        position: 'absolute',
                        width: '1387px',
                        height: '345px',
                        left: '31px',
                        top: '257px', // 1207 - 950
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        textAlign: 'center',
                    }}>
                        {/* Main Slogan */}
                        <div style={{
                            width: '1387px',
                            height: '164px',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontFamily: "'Noto Sans', sans-serif",
                            fontWeight: 700,
                            fontSize: '60px',
                            lineHeight: '82px',
                            letterSpacing: '0.03em',
                        }}>
                            {/* ... (Existing Slogan Text) ... */}
                            <p style={{
                                color: '#FFFFFF',
                                transition: 'all 1.5s cubic-bezier(0.16, 1, 0.3, 1) 0.2s',
                                opacity: isVisibleSection2 ? 1 : 0,
                                transform: isVisibleSection2 ? 'translateY(0)' : 'translateY(50px)'
                            }}>
                                만약, 백구 AI를 통해
                            </p>
                            <p style={{
                                display: 'inline-block',
                                transition: 'all 1.5s cubic-bezier(0.16, 1, 0.3, 1) 0.4s',
                                opacity: isVisibleSection2 ? 1 : 0,
                                transform: isVisibleSection2 ? 'translateY(0)' : 'translateY(50px)'
                            }}>
                                <span style={{ color: '#FFFC3E' }}>취</span>
                                <span style={{ color: '#FFF353' }}>업</span>
                                <span style={{ color: '#FFE676' }}>의</span>
                                <span> </span>
                                <span style={{ color: '#FFD69F' }}>귀</span>
                                <span style={{ color: '#FFD69F' }}>찮</span>
                                <span style={{ color: '#FFCDB7' }}>음</span>
                                <span style={{ color: '#DFABB6' }}>을</span>
                                <span> </span>
                                <span style={{ color: '#FAB4F3' }}>해</span>
                                <span style={{ color: '#DEABF6' }}>소</span>
                                <span style={{ color: '#D1A6F8' }}>할</span>
                                <span style={{ color: '#C3A2F9' }}>수</span>
                                <span style={{ color: '#A999FC' }}>있</span>
                                <span style={{ color: '#9E96FE' }}>다</span>
                                <span style={{ color: '#9994FF' }}>면</span>
                                <span style={{ color: '#8D88F2' }}>?</span>
                            </p>
                        </div>

                        {/* Middle Slogan (Sub-text) */}
                        <div className="flex flex-col mt-10" style={{
                            color: '#FFFFFF',
                            fontSize: '24px',
                            fontWeight: 400,
                            lineHeight: '1.5',
                            fontFamily: "'Noto Sans', sans-serif",
                            opacity: isVisibleSection2 ? 0.8 : 0,
                            transition: 'all 1.5s cubic-bezier(0.16, 1, 0.3, 1) 0.6s',
                            transform: isVisibleSection2 ? 'translateY(0)' : 'translateY(50px)'
                        }}>
                            <p>깃허브 분석 하나로</p>
                            <p>기업 추천부터 서류 완성까지</p>
                            <p>백구 AI로 열어가는 새로운 세상</p>
                        </div>
                    </div>

                    {/* Group 54: 분석하러 가기 Button (Enlarged) */}
                    <div
                        onClick={handleAnalyzeClick}
                        style={{
                            position: 'absolute',
                            width: '180px',
                            height: '50px',
                            left: '50%',
                            top: '650px',
                            background: '#FFFFFF',
                            borderRadius: '50px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transform: `translateX(-50%) translateY(${isVisibleSection2 ? '0' : '50px'})`,
                            transition: 'all 1.5s cubic-bezier(0.16, 1, 0.3, 1) 0.8s, transform 0.2s ease-out',
                            opacity: isVisibleSection2 ? 1 : 0,
                            zIndex: 20
                        }}
                        onMouseEnter={(e) => isVisibleSection2 && (e.currentTarget.style.transform = 'translateX(-50%) translateY(0) scale(1.05)')}
                        onMouseLeave={(e) => isVisibleSection2 && (e.currentTarget.style.transform = 'translateX(-50%) translateY(0) scale(1)')}
                    >
                        {/* Group 164: Inner Box - Border Removed */}
                        <div style={{
                            boxSizing: 'border-box',
                            width: '100%',
                            height: '100%',
                            background: '#FFFFFF',
                            border: 'none',
                            borderRadius: '50px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            {/* 분석하러 가기 Text */}
                            <span style={{
                                fontFamily: "'Wix Madefor Text', 'Noto Sans', sans-serif",
                                fontStyle: 'normal',
                                fontWeight: 700,
                                fontSize: '18px',
                                lineHeight: '1.2',
                                display: 'flex',
                                alignItems: 'center',
                                textAlign: 'center',
                                justifyContent: 'center',
                                color: '#000000',
                                letterSpacing: '0.05em'
                            }}>
                                분석하러 가기
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* ====== Section 3: Feature Highlights ====== */}
            <div ref={section3Ref}
                className="w-full bg-black relative flex flex-col items-center pb-20 mt-[150px]"
                style={{
                    minHeight: '650px',
                }}>
                <div
                    className="w-[1440px] flex flex-col items-center"
                    style={{
                        transform: `scale(${heroScale * 0.8})`,
                        transformOrigin: 'top center',
                    }}
                >
                    {/* Titles */}
                    <div className="text-center mb-16" style={{
                        transition: 'all 1.5s cubic-bezier(0.16, 1, 0.3, 1) 0.2s',
                        opacity: isVisibleSection3 ? 1 : 0,
                        transform: isVisibleSection3 ? 'translateY(0)' : 'translateY(50px)'
                    }}>
                        <h4 style={{
                            width: '579px',
                            height: '66px',
                            fontFamily: "'Noto Sans', sans-serif",
                            fontStyle: 'normal',
                            fontWeight: 700,
                            fontSize: '27px',
                            lineHeight: '37px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            textAlign: 'center',
                            letterSpacing: '0.03em',
                            color: '#6FDDFA',
                            marginBottom: '16px'
                        }}>
                            올인원 취업 솔루션 백구
                        </h4>
                        <h2 style={{
                            fontFamily: "'Inter', sans-serif",
                            fontWeight: 800,
                            fontSize: '72px',
                            color: '#FFFFFF',
                            letterSpacing: '-0.02em'
                        }}>
                            if (BAEKGU) {new Date().getFullYear()}
                        </h2>
                    </div>

                    {/* SVG Noise Filter Definition */}
                    <svg style={{ display: 'none' }}>
                        <filter id="noiseFilter" x="0%" y="0%" width="100%" height="100%">
                            <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="3" stitchTiles="stitch" result="noise" />
                            <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.9 0" in="noise" result="coloredNoise" />
                            <feComposite operator="in" in="coloredNoise" in2="SourceGraphic" result="compositeNoise" />
                            <feBlend mode="overlay" in="compositeNoise" in2="SourceGraphic" result="blendOut" />
                        </filter>
                    </svg>

                    {/* Feature Cards Grid */}
                    <div className="flex gap-8 px-10">
                        {[
                            { img: "/gitpic.svg", title: "Github 코드 & 포트폴리오 분석", desc: "기억보다 확실한 기록,\n수만 줄의 커밋과 포트폴리오를\n데이터 기반 기술 지표로 시각화합니다", grad: "from-[#FFF7AD] to-[#E8FE6F]", delay: "0.4s" },
                            { img: "/jobpic.svg", title: "개인화된 공고 추천", desc: "탐색을 넘어서 발견,\n코드 스타일과 문제 해결 성향에\n가장 Fit한 팀을 AI가 제안합니다", grad: "from-[#E3F6FF] to-[#B1A5FF]", delay: "0.4s" },
                            { img: "/aipic.svg", title: "AI 기반 맞춤형 자소서 생성", desc: "코드를 채용의 언어로,\n개발 경험과 기업 분석을 결합해\n데이터로 검증된 합격 자소서를\n완성합니다", grad: "from-[#FFF9C4] to-[#F29CBC]", delay: "0.4s" }
                        ].map((card, idx) => (
                            <div key={idx}
                                className={`w-[420px] bg-[#1E1E1E] rounded-[30px] overflow-hidden flex flex-col group hover:translate-y-[-10px] transition-transform duration-200`}
                                style={{
                                    animation: isVisibleSection3 ? `fadeInUp 1.0s cubic-bezier(0.16, 1, 0.3, 1) ${card.delay} forwards` : 'none',
                                    opacity: 0,
                                }}>
                                <div className={`h-[300px] w-full bg-gradient-to-br ${card.grad} flex items-center justify-center relative`}>
                                    <img
                                        src={card.img}
                                        alt={card.title}
                                        className="w-full h-full object-cover"
                                        style={{ filter: 'url(#noiseFilter)' }}
                                    />
                                </div>
                                <div className="p-8 flex flex-col gap-4">
                                    <h5 className="text-white font-bold text-[24px]">{card.title}</h5>
                                    {/* Updated styling: Bold and Light Gray */}
                                    <p className="text-[#D1D1D1] font-bold text-[18px] leading-relaxed whitespace-pre-line">
                                        {card.desc}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* ====== Section 4: Recommendations ====== */}
            <div className="w-full bg-black pt-20 pb-10">
                <div className="max-w-[1280px] w-full mx-auto px-8 scale-[0.9] origin-top">
                    {/* Header: Title + More Button */}
                    {/* Header: Title + More Button */}
                    <div className="flex items-baseline justify-between mb-8 border-b-[1.5px] border-[#3E3E3E] pb-4">
                        <h3 className="font-pretendard font-semibold text-[24px] leading-[36px] tracking-[0.03em] text-white">
                            <span className="text-[#DBF06D]">{user ? user.nickname : '사용자'}</span>님을 위한 채용공고 !
                        </h3>
                        <button
                            onClick={() => navigate('/job-postings')}
                            className="font-monda font-normal text-[17px] tracking-[0.03em] text-[#999999] hover:text-[#DBF06D] transition-colors"
                        >
                            더보기
                        </button>
                    </div>

                    {/* Job Cards Grid - 5 Columns */}
                    <div className="w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                        {matchedJobs.map((job, index) => (
                            <div
                                key={job.id}
                                style={{
                                    animation: `fadeUp 0.6s ease-out ${index * 0.05}s forwards`,
                                    opacity: 0
                                }}
                            >
                                <JobCard
                                    job={job}
                                    onClick={() => setSelectedJob(job)}
                                />
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* ====== Section 5: Last Chance for Top Picks ====== */}
            <div className="w-full min-h-screen relative flex flex-col justify-center pt-0 pb-20 bg-black">
                <div className="max-w-[1280px] w-full mx-auto px-8 relative scale-[0.9] origin-top">

                    {/* Header - Gray separator */}
                    <div className="flex items-end justify-between mb-8 border-b-[1.5px] border-[#3E3E3E] pb-4 relative">
                        <h3 className="font-pretendard font-semibold text-[24px] leading-[36px] tracking-[0.03em] text-white">
                            인기 공고를 지원할 마지막 기회 !
                        </h3>

                        <button
                            onClick={handleRefresh}
                            disabled={isRefreshing}
                            className={`flex items-center gap-2 text-white font-noto text-[15px] leading-[20px] tracking-[0.03em] transition-opacity mb-4 ${isRefreshing ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-80'}`}
                        >
                            {/* Refresh icon handling if needed */}
                        </button>
                    </div>

                    {/* Deadline Cards Grid */}
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-6 mt-10">
                        {deadlineJobs.length > 0 ? (
                            deadlineJobs.map((job, index) => (
                                <div
                                    key={job.postingId || index}
                                    style={{
                                        animation: `fadeUp 0.6s ease-out ${index * 0.05}s forwards`, // Faster stagger
                                        opacity: 0
                                    }}
                                >
                                    <DeadlineCard
                                        job={job}
                                        onClick={() => setSelectedJob(job)}
                                    />
                                </div>
                            ))
                        ) : (
                            <div className="col-span-full text-center text-gray-500 py-10">
                                마감 임박 공고가 없습니다.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Job Detail Modal */}
            {
                selectedJob && (
                    <JobDetailModal
                        job={selectedJob}
                        onClose={() => setSelectedJob(null)}
                    />
                )
            }
        </div >
    );
};

export default Home;
