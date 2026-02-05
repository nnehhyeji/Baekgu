import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import JobCard from '../components/features/jobs/JobCard';
import jobDetailImg from '../assets/job_detail_example.png';
import { getRecommendedJobs } from '../api/aiApi';
import { searchJobPostings } from '../api/jobApi';
import { convertCompanyType, convertCareerType } from '../utils/jobUtils';

const DeadlineCard = ({ job, onClick }) => {
    const [timeLeft, setTimeLeft] = useState('');
    const [isUrgent, setIsUrgent] = useState(false);

    useEffect(() => {
        const calculateTimeLeft = () => {
            if (!job.endDate) {
                setTimeLeft("상시채용");
                return;
            }

            const now = new Date();
            const end = new Date(job.endDate);
            const diff = end - now;

            if (diff <= 0) {
                setTimeLeft("마감");
                setIsUrgent(false);
                return;
            }

            // 24시간(ms) = 24 * 60 * 60 * 1000 = 86400000
            if (diff < 86400000) {
                setIsUrgent(true);
                const hours = Math.floor(diff / (1000 * 60 * 60));
                const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((diff % (1000 * 60)) / 1000);
                setTimeLeft(`${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`);
            } else {
                setIsUrgent(false);
                const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
                setTimeLeft(`D-${days}`);
            }
        };

        calculateTimeLeft();
        const timer = setInterval(calculateTimeLeft, 1000);

        return () => clearInterval(timer);
    }, [job.endDate]);

    return (
        <div
            onClick={onClick}
            className="w-full h-[180px] bg-white rounded-[10px] flex flex-col items-center justify-center p-4 cursor-pointer hover:shadow-lg transition-shadow"
        >
            {/* D-Day / Timer Badge */}
            <div className="mb-4 px-4 py-1 rounded-full bg-[#FF6E70] text-[#FFF4F4] font-noto font-medium text-[16px]">
                {timeLeft}
            </div>

            {/* Company Name */}
            <h4 className="font-noto font-normal text-[18px] text-center text-black line-clamp-1 w-full px-2">
                {job.companyName}
            </h4>
            <p className="font-wix text-[14px] text-gray-500 line-clamp-1 mt-1">
                {job.recruitTitle}
            </p>
        </div>
    );
};

const Home = () => {
    const [isRefreshing, setIsRefreshing] = useState(false);
    // Add state for matchedJobs and deadlineJobs
    const [matchedJobs, setMatchedJobs] = useState([]);
    const [deadlineJobs, setDeadlineJobs] = useState([]);
    const navigate = useNavigate(); // Assuming navigate is used later

    const fetchDeadlineJobs = async () => {
        try {
            // 마감일이 있는 공고를 가져오기 위해 일반 검색 활용
            // 정렬 기준: 조회수(viewCount) 내림차순
            // excludeEndDate: true (마감된 것 제외)
            const response = await searchJobPostings({
                excludeEndDate: true,
                size: 100,
                sort: 'viewCount,desc'
            });

            let jobsData = [];
            if (response && response.jobPostingResponseDtos) {
                jobsData = response.jobPostingResponseDtos;
            } else if (Array.isArray(response)) {
                jobsData = response;
            }

            // endDate가 유효하고 현재 시간보다 뒤인 것 필터
            const now = new Date();
            const validJobs = jobsData.filter(job => {
                if (!job.endDate) return false;
                const end = new Date(job.endDate);
                return end > now;
            });

            // 인기순(조회수) 내림차순 정렬 (동점 시 마감 임박순)
            validJobs.sort((a, b) => {
                const viewA = a.viewCount || 0;
                const viewB = b.viewCount || 0;
                if (viewB !== viewA) return viewB - viewA;
                return new Date(a.endDate) - new Date(b.endDate);
            });

            // 상위 10개만
            setDeadlineJobs(validJobs.slice(0, 10));

        } catch (error) {
            console.error("Failed to fetch deadline jobs:", error);
        }
    };

    const handleRefresh = async () => {
        if (isRefreshing) return;
        setIsRefreshing(true);
        await fetchDeadlineJobs();
        // 너무 빨리 끝나면 갱신된 느낌이 안 나므로 약간의 지연 추가
        setTimeout(() => setIsRefreshing(false), 500);
    };

    useEffect(() => {
        const fetchMatchedJobs = async () => {
            try {
                // 1. 추천 공고 시도 (로그인 + 분석된 유저)
                let data = null;
                try {
                    const response = await getRecommendedJobs();
                    // ... (기존 로직 동일) ...
                    const jobsData = response?.data?.jobPostings || response?.data;
                    if (Array.isArray(jobsData) && jobsData.length > 0) {
                        data = jobsData;
                    }
                } catch (e) { }

                // 2. 데이터가 없으면 일반 공고 조회
                if (!data) {
                    const response = await searchJobPostings({ excludeEndDate: true });
                    if (response && response.jobPostingResponseDtos) {
                        data = response.jobPostingResponseDtos;
                    }
                }

                if (data) {
                    const mappedJobs = data.slice(0, 4).map(job => ({
                        id: job.jobPostingId || job.postingId,
                        company: job.companyName,
                        title: job.recruitTitle,
                        image: job.recruitImage || job.companyImage || jobDetailImg,
                        tags: [
                            convertCompanyType(job.companyType),
                            convertCareerType(job.careerType)
                        ].filter(Boolean),
                        ...job
                    }));
                    setMatchedJobs(mappedJobs);
                }

            } catch (error) {
                console.error("Failed to fetch matched jobs:", error);
            }
        };

        fetchMatchedJobs();
        fetchDeadlineJobs(); // Call deadline fetch as well
    }, []);

    return (
        <div className="w-full bg-black flex flex-col items-center relative overflow-x-hidden">


            {/* (중략 - Section 2까지의 내용은 유지하고 Section 3의 버튼만 수정하기 위해 context를 잡기가 어려우므로, 
                User Instruction에 따라 'Home' 전체를 다시 쓰는 것보다는
                fetchDeadlineJobs ~ return 부분, 그리고 버튼 부분을 정확히 타겟팅하는 것이 좋음.
                하지만 replace_file_content는 한 번에 하나의 블록만 수정 가능.
                따라서 handleRefresh 추가와 버튼 수정 두 가지를 해야 함.
                
                전략 수정: fetchDeadlineJobs 함수 정의 바로 위에 state를 추가하고,
                fetchDeadlineJobs 아래에 handleRefresh를 추가하는 방식을 쓰기엔 파일 구조상 흩어져 있음.
                Home 컴포넌트 시작 부분에 state 추가가 필요함.
                
                가장 안전한 방법: MultiReplaceFileContent 사용.
            ) */}

            try {
            // 마감일이 있는 공고를 가져오기 위해 일반 검색 활용
            // 정렬 기준: 조회수(viewCount) 내림차순
            // excludeEndDate: true (마감된 것 제외)
            const response = await searchJobPostings({
                excludeEndDate: true,
            size: 100,
            sort: 'viewCount,desc'
            });

            let jobsData = [];
            if (response && response.jobPostingResponseDtos) {
                jobsData = response.jobPostingResponseDtos;
            } else if (Array.isArray(response)) {
                jobsData = response;
            }

            // endDate가 유효하고 현재 시간보다 뒤인 것 필터
            const now = new Date();
            const validJobs = jobsData.filter(job => {
                if (!job.endDate) return false;
            const end = new Date(job.endDate);
                return end > now;
            });

            // 인기순(조회수) 내림차순 정렬 (동점 시 마감 임박순)
            validJobs.sort((a, b) => {
                const viewA = a.viewCount || 0;
            const viewB = b.viewCount || 0;
            if (viewB !== viewA) return viewB - viewA;
            return new Date(a.endDate) - new Date(b.endDate);
            });

            // 상위 10개만
            setDeadlineJobs(validJobs.slice(0, 10));

        } catch (error) {
                console.error("Failed to fetch deadline jobs:", error);
        }
    };

    useEffect(() => {
        const fetchMatchedJobs = async () => {
            try {
                // 1. 추천 공고 시도 (로그인 + 분석된 유저)
                let data = null;
            try {
                    const response = await getRecommendedJobs();
            // ... (기존 로직 동일) ...
            const jobsData = response?.data?.jobPostings || response?.data;
                    if (Array.isArray(jobsData) && jobsData.length > 0) {
                data = jobsData;
                    }
                } catch (e) { }

                // 2. 데이터가 없으면 일반 공고 조회
            if (!data) {
                    const response = await searchJobPostings({excludeEndDate: true });
            if (response && response.jobPostingResponseDtos) {
                data = response.jobPostingResponseDtos;
                    }
                }

            if (data) {
                    const mappedJobs = data.slice(0, 4).map(job => ({
                id: job.jobPostingId || job.postingId,
            company: job.companyName,
            title: job.recruitTitle,
            image: job.recruitImage || job.companyImage || jobDetailImg,
            tags: [
            convertCompanyType(job.companyType),
            convertCareerType(job.careerType)
            ].filter(Boolean),
            ...job
                    }));
            setMatchedJobs(mappedJobs);
                }

            } catch (error) {
                console.error("Failed to fetch matched jobs:", error);
            }
        };

            fetchMatchedJobs();
            fetchDeadlineJobs(); // Call deadline fetch as well
    }, []);

            return (
            <div className="w-full bg-black flex flex-col items-center relative overflow-x-hidden">

                {/* ====== Section 1: Main Visual ====== */}
                <section className="w-full bg-black min-h-[1100px] flex flex-col items-center relative overflow-visible z-30">
                    {/* ... Section 1 Content ... */}
                    <div className="w-full max-w-[1440px] h-[1100px] relative mx-auto scale-[0.9] origin-top -translate-y-[80px] z-20">

                        {/* NEW ERA OF */}
                        <div className="absolute left-[277px] top-[196px] w-[886px] h-[204px] flex items-center justify-center pointer-events-none z-20">
                            <h1 className="font-noto font-bold text-[150px] leading-[204px] text-white text-center whitespace-nowrap">
                                NEW ERA OF
                            </h1>
                        </div>

                        {/* BAEKGU */}
                        <div className="absolute left-[435px] top-[311px] w-[571px] h-[204px] flex items-center justify-center pointer-events-none z-20">
                            <h1 className="font-noto font-bold text-[150px] leading-[204px] text-[#DBF06D] text-center whitespace-nowrap">
                                BAEKGU
                            </h1>
                        </div>

                        {/* Pixel Dog */}
                        <div className="absolute top-[380px] left-1/2 -translate-x-1/2 w-[360px] h-[460px] z-30">
                            <img
                                src="/pixel_dog.svg"
                                alt="Pixel Dog"
                                className="w-full h-full object-contain"
                                onError={(e) => {
                                    e.target.style.display = 'none';
                                }}
                            />
                        </div>

                        {/* Tech Stack */}
                        <div className="absolute left-[150px] top-[600px] w-[900px] pointer-events-none z-0">
                            <img
                                src="/tech_stack.svg"
                                alt="Tech Stack"
                                className="w-full h-auto object-contain opacity-90"
                                onError={(e) => { e.target.style.display = 'none'; }}
                            />
                        </div>

                    </div>
                </section>

                {/* ====== Section 2: Service Info & Recommendations ====== */}
                <div className="w-full min-h-screen relative flex flex-col justify-start py-20 bg-black pt-[350px]"> {/* 상단 여백 조절 */}
                    <div className="max-w-[1440px] w-full mx-auto px-8 relative scale-[0.9] origin-top">

                        {/* Top Area: Text + Developer Box */}
                        <div className="flex flex-col lg:flex-row justify-between items-start mb-40 relative">

                            {/* Left: Service Slogan */}
                            <div className="mt-20">
                                <h2 className="font-noto font-normal text-[50px] leading-[68px] tracking-[0.03em] text-white">
                                    합격의 힘을 모두에게<br />
                                    누구나 마주할 준비의 어려움,<br />
                                    백구가 바꿉니다
                                </h2>
                            </div>

                            {/* Right: DEVELoOPER Typography */}
                            <div className="relative w-[482px] h-[415px] mt-10 lg:mt-0 lg:ml-auto hidden lg:block">
                                {/* ... Boxes ... */}
                                {/* Box 1: DEV- */}
                                <div className="absolute top-0 right-0 w-[341px] h-[138px] bg-white flex items-center justify-center">
                                    <span className="font-pixelify font-normal text-[130px] leading-none tracking-[0.04em] text-black pt-2">
                                        DEV-
                                    </span>
                                </div>

                                {/* Box 2: ELoO- */}
                                <div className="absolute top-[138px] right-0 w-[482px] h-[139px] bg-white flex items-center justify-center">
                                    <span className="font-pixelify font-normal text-[130px] leading-none tracking-[0.04em] text-black pt-2">
                                        ELoO-
                                    </span>
                                </div>

                                {/* Box 3: PER- */}
                                <div className="absolute top-[277px] left-0 w-[316px] h-[138px] bg-white flex items-center justify-center">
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


                        {/* Bottom Area: Recommendations */}
                        <div className="w-full">
                            {/* Header: Title */}
                            <div className="flex items-end justify-between mb-8 border-b-[1.5px] border-white pb-4">
                                <h3 className="font-noto font-bold text-[38px] leading-[62px] tracking-[0.03em] text-white">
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
                                        <svg width="40" height="20" viewBox="0 0 40 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M0 10H38M38 10L29 1M38 10L29 19" stroke="#DCFE52" strokeWidth="3" />
                                        </svg>
                                    </button>
                                </div>

                                {/* Job Cards Grid */}
                                <div className="flex-grow w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                    {matchedJobs.map((job) => (
                                        <JobCard
                                            key={job.id}
                                            job={job}
                                            onClick={() => navigate(`/job-postings?jobId=${job.id}`)}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>

                    </div>
                </div>

                {/* ====== Section 3: Last Chance for Top Picks ====== */}
                <div className="w-full min-h-screen relative flex flex-col justify-center py-20 bg-black">
                    <div className="max-w-[1440px] w-full mx-auto px-8 relative scale-[0.9] origin-top">

                        {/* Header with Refresh Button */}
                        <div className="flex items-end justify-between mb-8 border-b-[1.5px] border-white pb-4 relative">
                            <h3 className="font-noto font-bold text-[38px] leading-[62px] tracking-[0.03em] text-white">
                                인기 공고를 지원할 마지막 기회 !
                            </h3>

                            <button
                                onClick={fetchDeadlineJobs}
                                className="flex items-center gap-2 text-white font-noto text-[15px] leading-[20px] tracking-[0.03em] hover:opacity-80 transition-opacity mb-4"
                            >
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M4 12C4 16.4183 7.58172 20 12 20C16.4183 20 20 16.4183 20 12C20 7.58172 16.4183 4 12 4C9.53618 4 7.33237 5.11306 5.86518 6.86518L4 8" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                    <path d="M4 4V8H8" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                                새로 불러오기
                            </button>
                        </div>

                        {/* Deadline Cards Grid */}
                        <div className="grid grid-cols-2 lg:grid-cols-5 gap-6 mt-10">
                            {deadlineJobs.length > 0 ? (
                                deadlineJobs.map((job, index) => (
                                    <DeadlineCard
                                        key={job.postingId || index}
                                        job={job}
                                        onClick={() => navigate(`/job-postings?jobId=${job.postingId}`)}
                                    />
                                ))
                            ) : (
                                <div className="col-span-full text-center text-gray-500 py-10">
                                    마감 임박 공고가 없습니다.
                                </div>
                            )}
                        </div>
                    </div>
                </div>

            </div >
            );
};

            export default Home;
