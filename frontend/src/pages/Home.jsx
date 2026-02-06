import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import JobCard from '../components/features/jobs/JobCard';
import JobDetailModal from '../components/features/jobs/JobDetailModal';
import jobDetailImg from '../assets/job_detail_example.png';
import { getRecommendedJobs } from '../api/aiApi';
import { searchJobPostings } from '../api/jobApi';
import { convertCompanyType, convertCareerType } from '../utils/jobUtils';

import DeadlineCard from '../components/features/jobs/DeadlineCard';

const Home = () => {
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [matchedJobs, setMatchedJobs] = useState([]);
    const [deadlineJobs, setDeadlineJobs] = useState([]);
    const [selectedJob, setSelectedJob] = useState(null);
    const [heroScale, setHeroScale] = useState(1);
    const [heroTextOpacity, setHeroTextOpacity] = useState(1);
    const [isHeroMounted, setIsHeroMounted] = useState(false);
    const [isFlowVisible, setIsFlowVisible] = useState(false);
    const [isBottomCopyVisible, setIsBottomCopyVisible] = useState(false);
    const [isSection2TopVisible, setIsSection2TopVisible] = useState(false);
    const techStackRef = useRef(null);
    const flowSectionRef = useRef(null);
    const section2TopRef = useRef(null);
    const navigate = useNavigate();

    const fetchDeadlineJobs = async () => {
        try {
            // [인기 공고를 지원할 마지막 기회 !]
            // 채용 공고 목록 API 연결
            // 타임아웃 방지를 위해 size를 적절히 조절(60)하고, 백엔드 정렬 대신 프론트엔드 정렬 사용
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

            // 마감일이 지나지 않은 공고만 필터링
            const now = new Date();
            const validJobs = jobsData.filter(job => {
                if (!job.endDate) return false;
                return new Date(job.endDate) > now;
            });

            // 정렬: 조회수 내림차순 -> 마감임박 오름차순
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

    useEffect(() => {
        const fetchMatchedJobs = async () => {
            try {
                // [추천 채용 공고 !]
                // 1. 로그인 + 깃 연결 + 분석 완료 사용자:
                //    분석 리포트의 추천 API(getRecommendedJobs)와 동일한 결과를 가져옵니다.
                let data = null;

                try {
                    const response = await getRecommendedJobs();
                    // 응답 데이터 구조 유연하게 처리
                    const jobsData = response?.data?.jobPostings || response?.data || response;

                    if (Array.isArray(jobsData) && jobsData.length > 0) {
                        data = jobsData;
                    }
                } catch (e) {
                    // 2. 비로그인 / 깃 미연결 / 분석 리포트 없음:
                    //    위 API 호출이 실패하거나(401/404), 권한이 없으므로 아래 폴백 로직으로 이동합니다.
                    console.log("맞춤 공고 조회가 불가능하여 일반 공고로 대체합니다.");
                }

                // 3. 일반 공고 (Fallback):
                //    위 조건에 해당하지 않는 모든 사용자에게는 최근 채용 공고를 대신 보여줍니다.
                if (!data) {
                    const fallbackResponse = await searchJobPostings({ excludeEndDate: true, size: 4 });
                    if (fallbackResponse && fallbackResponse.jobPostingResponseDtos) {
                        data = fallbackResponse.jobPostingResponseDtos;
                    } else if (Array.isArray(fallbackResponse)) {
                        data = fallbackResponse;
                    }
                }

                if (Array.isArray(data)) {
                    const mappedJobs = data.slice(0, 4).map(job => ({
                        id: job.jobPostingId || job.postingId,
                        company: job.companyName,
                        title: job.recruitTitle,
                        image: job.recruitImage || job.companyImage || jobDetailImg,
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
        setIsHeroMounted(true);

        const handleScroll = () => {
            const scrollY = window.scrollY || window.pageYOffset || 0;

            // NEW ERA OF BAEKGU 글자만: 내리면 작아지고 올리면 커짐
            const maxScroll = 600;
            const scrollProgress = Math.min(scrollY / maxScroll, 1);
            const minScale = 0.5;
            const scale = 1 - scrollProgress * (1 - minScale);
            setHeroScale(scale);

            // 글자: SVG 블럭 맨 밑까지 스크롤되면 사라짐
            const el = techStackRef.current;
            if (el) {
                const rect = el.getBoundingClientRect();
                const svgBottom = rect.bottom;
                const fadeStart = 150; // 이 구간부터 서서히 사라짐
                let opacity = 1;
                if (svgBottom < fadeStart) {
                    opacity = Math.max(0, svgBottom / fadeStart);
                }
                setHeroTextOpacity(opacity);
            }
        };

        handleScroll();
        window.addEventListener('scroll', handleScroll);

        return () => {
            window.removeEventListener('scroll', handleScroll);
        };
    }, []);

    useEffect(() => {
        const flowEl = flowSectionRef.current;
        const topEl = section2TopRef.current;
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.target === topEl) setIsSection2TopVisible(entry.isIntersecting);
                    if (entry.target === flowEl) {
                        if (entry.isIntersecting) {
                            setIsFlowVisible(true);
                            setIsBottomCopyVisible(true);
                        } else {
                            setIsFlowVisible(false);
                            setIsBottomCopyVisible(false);
                        }
                    }
                });
            },
            { threshold: 0.12 }
        );
        if (topEl) observer.observe(topEl);
        if (flowEl) observer.observe(flowEl);
        return () => observer.disconnect();
    }, []);

    return (
        <div className="w-full bg-black flex flex-col items-center relative overflow-x-hidden min-h-screen">

            {/* ====== Section 1: Main Visual ====== */}
            <section className="w-full bg-black min-h-[700px] sm:min-h-[900px] lg:min-h-[1100px] flex flex-col items-center relative overflow-visible z-30">
                <div
                    className="w-full max-w-[1440px] h-[700px] sm:h-[900px] lg:h-[1100px] relative mx-auto origin-top z-20"
                    style={{ transform: 'translateY(-80px)' }}
                >
                    {/* NEW ERA OF / BAEKGU: 처음 서서히 등장, 스크롤에 따라 크기 변하고 SVG 맨 밑 지나면 사라짐 */}
                    <div
                        className="absolute inset-0 pointer-events-none z-20 flex items-start justify-center"
                        style={{
                            transform: `scale(${isHeroMounted ? heroScale : heroScale * 0.9})`,
                            opacity: isHeroMounted ? heroTextOpacity : 0,
                            transition: 'transform 0.2s ease-out, opacity 0.6s ease-out',
                            willChange: 'transform, opacity',
                        }}
                    >
                        {/* NEW ERA OF - 반응형 위치/크기 */}
                        <div className="absolute left-[5%] sm:left-[12%] lg:left-[277px] top-[8%] sm:top-[12%] lg:top-[196px] w-[90%] sm:w-[85%] lg:w-[886px] max-w-[886px] h-auto flex items-center justify-center">
                            <h1 className="font-noto font-bold text-[40px] sm:text-[80px] lg:text-[150px] leading-none text-white text-center whitespace-nowrap flex items-end justify-center gap-[4px] sm:gap-[16px] lg:gap-[32px]">
                                {/* NEW */}
                                <span className="flex items-end gap-[2px] sm:gap-[6px]">
                                    <span className="font-noto font-bold leading-none text-white h-[1em] flex items-end">N</span>
                                    <span className="font-pixelify font-normal leading-none text-white h-[0.92em] flex items-end text-[1.08em] pb-[0.02em]">E</span>
                                    <span className="font-noto font-bold leading-none text-white h-[1em] flex items-end">W</span>
                                </span>
                                {/* ERA */}
                                <span className="flex items-end gap-[2px] sm:gap-[6px]">
                                    <span className="font-noto font-bold leading-none text-white h-[1em] flex items-end">E</span>
                                    <span className="font-pixelify font-normal leading-none text-white h-[0.92em] flex items-end text-[1.08em] pb-[0.02em]">R</span>
                                    <span className="font-noto font-bold leading-none text-white h-[1em] flex items-end">A</span>
                                </span>
                                {/* OF */}
                                <span className="flex items-end gap-[2px] sm:gap-[6px]">
                                    <span className="font-pixelify font-normal leading-none text-white h-[0.92em] flex items-end text-[1.08em] pb-[0.02em]">O</span>
                                    <span className="font-noto font-bold leading-none text-white h-[1em] flex items-end">F</span>
                                </span>
                            </h1>
                        </div>

                        {/* BAEKGU - 반응형 위치/크기 */}
                        <div className="absolute left-1/2 -translate-x-1/2 lg:left-[435px] lg:translate-x-0 top-[18%] sm:top-[22%] lg:top-[311px] w-[85%] sm:w-[75%] lg:w-[571px] max-w-[571px] flex items-center justify-center pointer-events-none z-20">
                            <h1 className="font-noto font-bold text-[40px] sm:text-[80px] lg:text-[150px] leading-none text-[#DBF06D] text-center whitespace-nowrap flex items-end justify-center gap-[2px] sm:gap-[6px]">
                                <span className="font-noto font-bold leading-none text-[#DBF06D] h-[1em] flex items-end">B</span>
                                <span className="font-pixelify font-normal leading-none text-[#DBF06D] h-[0.92em] flex items-end text-[1.08em] pb-[0.02em]">A</span>
                                <span className="font-noto font-bold leading-none text-[#DBF06D] h-[1em] flex items-end">E</span>
                                <span className="font-noto font-bold leading-none text-[#DBF06D] h-[1em] flex items-end">K</span>
                                <span className="font-noto font-bold leading-none text-[#DBF06D] h-[1em] flex items-end">G</span>
                                <span className="font-pixelify font-normal leading-none text-[#DBF06D] h-[0.92em] flex items-end text-[1.08em] pb-[0.02em]">U</span>
                            </h1>
                        </div>
                    </div>

                    {/* Pixel Dog - 처음 서서히 등장, 사이즈 유지 */}
                    <div
                        className="absolute top-[360px] left-1/2 -translate-x-1/2 w-[280px] sm:w-[320px] lg:w-[360px] h-[360px] sm:h-[400px] lg:h-[460px] z-30"
                        style={{
                            opacity: isHeroMounted ? 1 : 0,
                            transition: 'opacity 0.7s ease-out 0.15s',
                        }}
                    >
                        <img
                            src="/pixel_dog.svg"
                            alt="Pixel Dog"
                            className="w-full h-full object-contain"
                            onError={(e) => {
                                e.target.style.display = 'none';
                            }}
                        />
                    </div>

                    {/* Tech Stack - 처음 서서히 등장, 사이즈 유지, 글자 사라짐 기준점 */}
                    {/* <div
                        ref={techStackRef}
                        className="absolute left-[5%] sm:left-[10%] lg:left-[150px] top-[580px] sm:top-[620px] lg:top-[650px] w-[90%] sm:w-[85%] lg:w-[900px] max-w-[900px] pointer-events-none z-0"
                        style={{
                            opacity: isHeroMounted ? 1 : 0,
                            transition: 'opacity 0.7s ease-out 0.3s',
                        }}
                    >
                        <img
                            src="/tech_stack.svg"
                            alt="Tech Stack"
                            className="w-full h-auto object-contain opacity-90"
                            onError={(e) => { e.target.style.display = 'none'; }}
                        />
                    </div> */}

                </div>
            </section>

            {/* ====== Section 2: Service Info & Recommendations ====== */}
            <div className="w-full min-h-screen relative flex flex-col justify-start py-12 sm:py-16 lg:py-20 bg-black pt-[30px] sm:pt-[50px] lg:pt-[60px]">
                <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 relative scale-[0.95] sm:scale-[0.92] lg:scale-[0.9] origin-top">
                    <style>{`
                        @keyframes fadeUp {
                            from { opacity: 0; transform: translateY(20px); }
                            to { opacity: 1; transform: translateY(0); }
                        }
                    `}</style>

                    {/* Top Area: Text + Developer Box (스크롤 시 애니메이션, 살짝 올려서 배치) */}
                    <div
                        ref={section2TopRef}
                        className="flex flex-col lg:flex-row justify-between items-start mb-24 lg:mb-80 relative mt-0"
                        style={{
                            opacity: isSection2TopVisible ? 1 : 0,
                            transform: isSection2TopVisible ? 'translateY(0)' : 'translateY(32px)',
                            transition: 'transform 0.6s ease-out, opacity 0.6s ease-out',
                        }}
                    >
                        {/* Left: Service Slogan */}
                        <div className="w-full lg:max-w-[60%]">
                            <h2 className="font-pretendard font-medium text-[24px] sm:text-[34px] lg:text-[44px] leading-tight sm:leading-[48px] lg:leading-[60px] tracking-[0.03em] text-white">
                                합격의 힘을 모두에게<br />
                                누구나 마주할 준비의 어려움,<br />
                                백구가 바꿉니다
                            </h2>
                        </div>

                        {/* Right: DEVELoOPER Typography */}
                        <div className="relative w-full max-w-[482px] h-[320px] sm:h-[360px] lg:h-[415px] mt-8 lg:mt-0 lg:ml-auto hidden lg:block flex-shrink-0">
                            {/* Box 1: DEV- */}
                            <div className="absolute top-0 right-0 w-[341px] h-[140px] bg-white flex items-center justify-center">
                                <span className="font-pixelify font-normal text-[130px] leading-none tracking-[0.04em] text-black pt-2">
                                    DEV-
                                </span>
                            </div>

                            {/* Box 2: ELoO- */}
                            <div className="absolute top-[138px] right-0 w-[482px] h-[140px] bg-white flex items-center justify-center">
                                <span className="font-pixelify font-normal text-[130px] leading-none tracking-[0.04em] text-black pt-2">
                                    ELoO-
                                </span>
                            </div>

                            {/* Box 3: PER- */}
                            <div className="absolute top-[277px] left-0 w-[316px] h-[139px] bg-white flex items-center justify-center">
                                <span className="font-pixelify font-normal text-[130px] leading-none tracking-[0.04em] text-black pt-2">
                                    PER-
                                </span>
                            </div>

                            {/* </> Icon */}
                            <div className="absolute top-[343px] left-[324px] w-[152px] h-[73px] flex items-center justify-center">
                                <span className="font-pixelify font-normal text-[70px] leading-none tracking-[0.03em] text-white">
                                    {'</>'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Flow Cards + 오른쪽 문구 (스크롤 시 애니메이션) */}
                    <div
                        ref={flowSectionRef}
                        className="w-full flex flex-col lg:flex-row justify-between items-start gap-12 mt-16 mb-40"
                    >
                        {/* 왼쪽: 플로우 카드 (New Design - 3x2 Grid Fixed) */}
                        <div
                            className="w-full lg:w-auto flex-shrink-0"
                            style={{
                                opacity: isFlowVisible ? 1 : 0,
                                transform: isFlowVisible ? 'translateY(0)' : 'translateY(36px)',
                                transition: 'opacity 0.6s ease-out, transform 0.6s ease-out',
                            }}
                        >
                            <div className="grid grid-cols-3 gap-[11px] w-fit mx-auto relative cursor-default">
                                {/* Row 1 */}
                                {/* 01: White, Round 30 */}
                                <div className="w-[160px] h-[159px] bg-[#FFFFFF] rounded-[30px] relative font-noto p-4 flex flex-col justify-between hover:scale-[1.02] transition-transform duration-300">
                                    <p className="font-noto text-[15px] text-black leading-tight break-keep">Git hub<br />연결하기</p>
                                    <div className="flex items-center gap-1 font-noto text-[15px] text-black mt-auto">
                                        <span>01</span>
                                    </div>
                                </div>

                                {/* 02: #FCFFEC, Round 30 */}
                                <div className="w-[160px] h-[159px] bg-[#FCFFEC] rounded-[30px] relative font-noto p-4 flex flex-col justify-between hover:scale-[1.02] transition-transform duration-300">
                                    <p className="font-noto text-[15px] text-black leading-tight break-keep">내 repository<br />분석하기</p>
                                    <div className="flex items-center gap-1 font-noto text-[15px] text-black mt-auto">
                                        <span>02</span>
                                    </div>
                                </div>

                                {/* 03: #F9FFD7, Round 30 + TR 120 */}
                                <div className="w-[160px] h-[159px] bg-[#F9FFD7] rounded-[30px] rounded-tr-[120px] relative font-noto p-4 flex flex-col justify-between hover:scale-[1.02] transition-transform duration-300">
                                    <p className="font-noto text-[15px] text-black leading-tight break-keep pr-2">나에게 fit한<br />공고 추천 받기</p>
                                    <div className="flex items-center gap-1 font-noto text-[15px] text-black mt-auto">
                                        <span>03</span>
                                    </div>
                                </div>

                                {/* Row 2 */}
                                {/* Goal: #E8FE6F, Round 30 + TL 120 */}
                                <div className="w-[160px] h-[159px] bg-[#E8FE6F] rounded-[30px] rounded-tl-[120px] relative font-noto p-4 flex flex-col justify-between hover:scale-[1.02] transition-transform duration-300">
                                    <p className="font-noto text-[15px] text-black leading-tight break-keep text-right w-full pr-1">제출하고<br />합격하기</p>
                                    <div className="absolute left-5 bottom-5 flex items-center gap-1 font-noto text-[15px] text-black">
                                        <span>goal !</span>
                                    </div>
                                </div>

                                {/* 05: #E8FE6F, Round 30 */}
                                <div className="w-[160px] h-[159px] bg-[#E8FE6F] rounded-[30px] relative font-noto p-4 flex flex-col justify-between hover:scale-[1.02] transition-transform duration-300">
                                    <p className="font-noto text-[15px] text-black leading-tight break-keep">합격 자기소개서<br />작성</p>
                                    <div className="absolute left-5 bottom-5 flex items-center gap-1 font-noto text-[15px] text-black">
                                        <span>05</span>
                                    </div>
                                </div>

                                {/* 04: #E8FE6F, Round 30 + BR 120 */}
                                <div className="w-[160px] h-[159px] bg-[#E8FE6F] rounded-[30px] rounded-br-[120px] relative font-noto p-4 flex flex-col justify-between hover:scale-[1.02] transition-transform duration-300">
                                    <p className="font-noto text-[15px] text-black leading-tight break-keep">자기소개서 초안<br />생성 받기</p>
                                    <div className="absolute left-5 bottom-5 flex items-center gap-1 font-noto text-[15px] text-black">
                                        <span>04</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 오른쪽: 문구 3줄 (노토산스) */}
                        <div
                            className="w-full lg:flex-1 flex justify-end items-center lg:items-end min-w-0 lg:pt-[300px]"
                            style={{
                                opacity: isBottomCopyVisible ? 1 : 0,
                                transform: isBottomCopyVisible ? 'translateY(0)' : 'translateY(36px)',
                                transition: 'opacity 0.6s ease-out 0.1s, transform 0.6s ease-out 0.1s',
                            }}
                        >
                            <div className="font-pretendard font-medium text-[20px] sm:text-[28px] lg:text-[42px] leading-tight sm:leading-[48px] lg:leading-[60px] tracking-[0.03em] text-white text-right whitespace-nowrap">
                                단순한 채용을 넘어,<br />
                                수많은 공고 속에서 길을 잃지 않게<br />
                                당신의 진심이 닿을 곳, 백구가 제안합니다
                            </div>
                        </div>
                    </div>

                    {/* Bottom Area: Recommendations */}
                    <div className="w-full">
                        {/* Header: Title */}
                        <div className="flex items-end justify-between mb-8 border-b-[1.5px] border-white pb-4">
                            <h3 className="font-pretendard font-semibold text-[32px] leading-[52px] tracking-[0.03em] text-white">
                                추천 채용 공고 !
                            </h3>
                        </div>

                        {/* Body: Button (Left) + Grid (Right) */}
                        <div className="flex flex-col lg:flex-row items-start gap-10">
                            {/* More Button */}
                            <div className="flex-shrink-0 mt-2">
                                <button
                                    onClick={() => navigate('/job-postings')}
                                    className="font-monda font-normal text-[28px] leading-[46px] tracking-[0.03em] text-white flex items-center gap-2 hover:opacity-80 transition-opacity"
                                >
                                    more
                                    <svg width="30" height="20" viewBox="0 0 30 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M0 10H28M28 10L19 1M28 10L19 19" stroke="#DCFE52" strokeWidth="3" />
                                    </svg>
                                </button>
                            </div>

                            {/* Job Cards Grid */}
                            <div className="flex-grow w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                {matchedJobs.map((job, index) => (
                                    <div
                                        key={job.id}
                                        style={{
                                            animation: `fadeUp 0.6s ease-out ${index * 0.1}s forwards`,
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

                </div>
            </div>

            {/* ====== Section 3: Last Chance for Top Picks ====== */}
            <div className="w-full min-h-screen relative flex flex-col justify-center py-20 bg-black">
                <div className="max-w-[1280px] w-full mx-auto px-8 relative scale-[0.9] origin-top">

                    {/* Header with Refresh Button */}
                    <div className="flex items-end justify-between mb-8 border-b-[1.5px] border-white pb-4 relative">
                        <h3 className="font-pretendard font-semibold text-[32px] leading-[52px] tracking-[0.03em] text-white">
                            인기 공고를 지원할 마지막 기회 !
                        </h3>

                        <button
                            onClick={handleRefresh}
                            disabled={isRefreshing}
                            className={`flex items-center gap-2 text-white font-noto text-[15px] leading-[20px] tracking-[0.03em] transition-opacity mb-4 ${isRefreshing ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-80'}`}
                        >
                            {/* <svg
                                width="24"
                                height="24"
                                viewBox="0 0 24 24"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                                className={`transition-transform duration-500 ${isRefreshing ? 'animate-spin' : ''}`}
                            >
                                <path d="M4 12C4 16.4183 7.58172 20 12 20C16.4183 20 20 16.4183 20 12C20 7.58172 16.4183 4 12 4C9.53618 4 7.33237 5.11306 5.86518 6.86518L4 8" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M4 4V8H8" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg> */}
                            {/* {isRefreshing ? '불러오는 중...' : '새로 불러오기'} */}
                        </button>
                    </div>

                    {/* Deadline Cards Grid */}
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-6 mt-10">
                        {deadlineJobs.length > 0 ? (
                            deadlineJobs.map((job, index) => (
                                <div
                                    key={job.postingId || index}
                                    style={{
                                        animation: `fadeUp 0.6s ease-out ${index * 0.1}s forwards`,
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
            {selectedJob && (
                <JobDetailModal
                    job={selectedJob}
                    onClose={() => setSelectedJob(null)}
                />
            )}
        </div >
    );
};

export default Home;
