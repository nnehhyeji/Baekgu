import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import JobCard from '../components/features/jobs/JobCard';
import JobDetailModal from '../components/features/jobs/JobDetailModal';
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
            <div className={`mb-4 px-4 py-1 rounded-full font-noto font-medium text-[16px] ${isUrgent
                    ? 'bg-[#FF6E70] text-[#FFF4F4]'
                    : 'bg-[#FF6E70] text-[#FFF4F4]' // 요청대로 항상 이 색상 유지
                }`}>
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
    const [matchedJobs, setMatchedJobs] = useState([]);
    const [deadlineJobs, setDeadlineJobs] = useState([]);
    const [selectedJob, setSelectedJob] = useState(null);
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

    return (
        <div className="w-full bg-black flex flex-col items-center relative overflow-x-hidden">

            {/* ====== Section 1: Main Visual ====== */}
            <section className="w-full bg-black min-h-[1100px] flex flex-col items-center relative overflow-visible z-30">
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
            <div className="w-full min-h-screen relative flex flex-col justify-start py-20 bg-black pt-[350px]">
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
                                        onClick={() => setSelectedJob(job)}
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
                            onClick={handleRefresh}
                            disabled={isRefreshing}
                            className={`flex items-center gap-2 text-white font-noto text-[15px] leading-[20px] tracking-[0.03em] transition-opacity mb-4 ${isRefreshing ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-80'}`}
                        >
                            <svg
                                width="24"
                                height="24"
                                viewBox="0 0 24 24"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                                className={`transition-transform duration-500 ${isRefreshing ? 'animate-spin' : ''}`}
                            >
                                <path d="M4 12C4 16.4183 7.58172 20 12 20C16.4183 20 20 16.4183 20 12C20 7.58172 16.4183 4 12 4C9.53618 4 7.33237 5.11306 5.86518 6.86518L4 8" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M4 4V8H8" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            {isRefreshing ? '불러오는 중...' : '새로 불러오기'}
                        </button>
                    </div>

                    {/* Deadline Cards Grid */}
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-6 mt-10">
                        {deadlineJobs.length > 0 ? (
                            deadlineJobs.map((job, index) => (
                                <DeadlineCard
                                    key={job.postingId || index}
                                    job={job}
                                    onClick={() => setSelectedJob(job)}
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
