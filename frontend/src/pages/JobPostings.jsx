
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import JobCard from '../components/features/jobs/JobCard';
import JobFilter from '../components/features/jobs/JobFilter';
import JobDetailModal from '../components/features/jobs/JobDetailModal';
import { searchJobPostings, getJobPostingDetail } from '../api/jobApi';
import { getRecommendedJobs } from '../api/aiApi';
import jobDetailImg from '../assets/job_detail_example.png';
import {
    convertCompanyType,
    convertCareerType,
    convertToCompanyTypeEnum,
    convertToRecruitTypeEnum
} from '../utils/jobUtils';
import useAuthStore from '../store/useAuthStore';

const JobPostings = () => {
    const { user } = useAuthStore();
    // ... (기존 상태 변수들)
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedJob, setSelectedJob] = useState(null);
    const [searchParams, setSearchParams] = useSearchParams();

    const [filterParams, setFilterParams] = useState({
        keyword: '',
        companyType: null,
        recruitType: null
    });

    const fetchJobs = async () => {
        setLoading(true);
        try {
            const sortParam = searchParams.get('sort');

            let data;

            // 1. 추천 공고 모드 (sort=recommendation) 또는 스마트 기본 정렬
            // 스마트 기본 정렬: 정렬 파라미터와 검색어가 없을 때, 추천 공고를 먼저 시도
            const isDefaultState = !sortParam && !filterParams.keyword && !filterParams.companyType && !filterParams.recruitType;
            let showRecommendations = sortParam === 'recommendation';

            if (isDefaultState) {
                try {
                    // 백엔드에서 최신 리포트 기반 맞춤 공고를 자동으로 반환함
                    // (내부적으로 findTopByUserIdOrderByCreatedAtDesc 사용)
                    const response = await getRecommendedJobs();
                    const jobsData = response?.data?.jobPostings || response?.data;

                    if (Array.isArray(jobsData) && jobsData.length > 0) {
                        showRecommendations = true;
                        data = jobsData;
                    }
                    // 실패 시 아래 else 블록의 일반 검색으로 자동 폴백
                } catch (ignore) {
                }
            } else if (showRecommendations) {
                // 명시적으로 정렬을 요청한 경우
                try {
                    const response = await getRecommendedJobs();
                    const jobsData = response?.data?.jobPostings || response?.data?.bookmarks || response?.data;
                    data = Array.isArray(jobsData) ? jobsData : [];
                } catch (error) {
                    console.warn("추천 공고 조회 실패:", error);
                    data = [];
                }
            }

            if (showRecommendations && data) {
                // 추천 공고 매핑
                const mappedJobs = data.map(job => ({
                    id: job.jobPostingId || job.postingId,
                    company: job.companyName,
                    title: job.recruitTitle,
                    image: job.recruitImage || job.companyImage || jobDetailImg,
                    companyType: job.companyType || 'KAKAO',
                    careerType: job.careerType || 'EXPERIENCED', // 값이 없으면 기본값
                    tags: [
                        convertCompanyType(job.companyType),
                        convertCareerType(job.careerType)
                    ].filter(Boolean),
                    ...job
                }));
                // 중복 제거 (Map은 키의 유일성을 보장하므로, id를 키로 사용)
                const uniqueJobs = Array.from(new Map(mappedJobs.map(job => [job.id, job])).values());
                setJobs(uniqueJobs);
            } else {
                // 2. 일반 검색 모드 (기본/필터)
                const apiParams = {
                    keyword: filterParams.keyword,
                    companyType: convertToCompanyTypeEnum(filterParams.companyType),
                    careerType: convertToRecruitTypeEnum(filterParams.recruitType),
                    excludeEndDate: true
                };

                const response = await searchJobPostings(apiParams);
                const searchData = response; // searchJobPostings returns response.data directly? (Checked previous code: looks like it returns response object but line 70 said data=response. Need to be careful. Reverting to previous assumption: response is the data object or contains jobPostingResponseDtos)

                // 이전 코드 (line 70): data = response; 
                // 이전 코드 (line 73): if (data && data.jobPostingResponseDtos)
                // 따라서 response 자체가 데이터 객체임.

                if (searchData && searchData.jobPostingResponseDtos) {
                    const mappedJobs = searchData.jobPostingResponseDtos.map(job => ({
                        ...job,
                        id: job.postingId,
                        company: job.companyName,
                        title: job.recruitTitle,
                        image: job.recruitImage || jobDetailImg,
                        tags: [
                            convertCareerType(job.careerType)
                        ].filter(Boolean)
                    }));
                    // 중복 제거
                    const uniqueJobs = Array.from(new Map(mappedJobs.map(job => [job.id, job])).values());
                    setJobs(uniqueJobs);
                } else {
                    setJobs([]);
                }
            }
        } catch (error) {
            console.error('Failed to fetch jobs:', error);
            setJobs([]);
        } finally {
            setLoading(false);
        }
    };

    // 필터, 검색어, 또는 URL 파라미터(sort) 변경 시 재호출
    useEffect(() => {
        fetchJobs();
    }, [filterParams, searchParams.get('sort')]); // sort 변경 감지 추가



    // URL 파라미터(jobId) 처리: 목록에 없는 경우 단건 조회 지원
    useEffect(() => {
        const fetchJobDetail = async (jobId) => {
            // 로딩 중이거나 이미 선택된 공고가 해당 ID라면 스킵하는 로직을 넣을 수도 있지만,
            // 여기서는 단순히 API를 호출합니다.
            try {
                const response = await getJobPostingDetail(jobId);
                const detailData = response.data.data;

                if (detailData) {
                    // JobCard/Modal 호환 매핑
                    const mappedJob = {
                        ...detailData,
                        id: detailData.postingId || detailData.id,
                        company: detailData.companyName,
                        title: detailData.recruitTitle,
                        image: detailData.recruitImage || jobDetailImg,
                        // 상세 조회 DTO에만 있는 필드들도 그대로 들어감
                    };
                    setSelectedJob(mappedJob);
                }
            } catch (error) {
                console.error("공고 상세 조회 실패:", error);
                // 존재하지 않는 공고거나 에러 발생 시
                // 사용자에게 알리거나 모달을 닫을 수 있음
                // alert("해당 공고를 찾을 수 없습니다.");
            }
        };

        const jobIdStr = searchParams.get('jobId');
        if (jobIdStr) {
            const jobId = parseInt(jobIdStr, 10);

            // 1. 현재 로드된 목록(jobs)에서 먼저 찾아본다.
            const existingJob = jobs.find(j => j.id === jobId);

            if (existingJob) {
                setSelectedJob(existingJob);
            } else {
                // 2. 목록에 없으면(북마크에서 넘어왔거나 등) 단건 조회를 시도한다.
                fetchJobDetail(jobId);
            }
        } else {
            setSelectedJob(null);
        }
    }, [searchParams, jobs]); // jobs가 바뀔 때도 재평가 (fetchJobs 완료 시점 등)


    // 검색 핸들러 
    const handleSearch = (keyword) => {
        setFilterParams(prev => ({ ...prev, keyword }));
    };

    // 필터 변경 핸들러
    const handleFilterChange = (type, value) => {
        if (type === 'company') {
            setFilterParams(prev => ({ ...prev, companyType: value === 'All' ? null : value }));
        } else if (type === 'recruit') {
            setFilterParams(prev => ({ ...prev, recruitType: value === 'All' ? null : value }));
        }
    };

    // 공고 클릭 핸들러
    const handleJobClick = (job) => {
        setSearchParams({ jobId: job.id });
    };

    // 모달 닫기
    const handleCloseModal = () => {
        setSearchParams({});
    };

    return (
        <div className="min-h-screen bg-black pb-20 font-sans selection:bg-[#DBF06D] selection:text-black overflow-x-hidden">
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
            {/* 히어로 섹션 - Figma 디자인 절대 좌표 적용 */}
            <div className="w-full bg-black flex justify-center items-center overflow-hidden mt-8 mb-4">
                {/* 
                    기준 해상도 1440px에 맞춘 컨테이너.
                    화면이 작아지면 스크롤이 생기는 대신 scale로 줄어들게 하거나, 
                    단순히 넘치는 부분은 잘리도록 처리 (사용자 요청 디자인 우선)
                */}
                <div className="relative w-[1440px] h-[480px] shrink-0 origin-top transform md:scale-[0.8] sm:scale-[0.5] scale-[0.35]">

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

            {/* 메인 컨텐츠 영역 - 너비 1100px로 축소 및 상단 여백 축소 */}
            <div className="w-full max-w-[1100px] mx-auto px-8 flex flex-col gap-2 mt-[8px]">
                {/* 필터 바 */}
                <div className='flex justify-end'>
                    <JobFilter onSearch={handleSearch} onFilterChange={handleFilterChange} />
                </div>

                {/* 공고 카운트 */}
                <div className="font-['Wix_Madefor_Text'] text-[15px] leading-tight">
                    <span className="font-bold text-[#DBF06D]">{jobs.length}</span>
                    <span className="font-normal text-white">개의 포지션이 열려있어요.</span>
                </div>

                {/* 공고 그리드 리스트 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-12">
                    {loading ? (
                        <div className="col-span-full py-32 flex justify-center items-center">
                            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#DBF06D]"></div>
                        </div>
                    ) : jobs.length > 0 ? (
                        jobs.map((job) => (
                            <JobCard
                                key={job.id}
                                job={{
                                    ...job,
                                    tags: [convertCompanyType(job.companyType), convertCareerType(job.careerType)].filter(Boolean)
                                }}
                                onClick={() => handleJobClick(job)}
                            />
                        ))
                    ) : (
                        <div className="col-span-full py-32 text-center">
                            <p className="text-xl text-gray-500 font-light">조건에 맞는 공고가 없습니다.</p>
                        </div>
                    )}
                </div>
            </div>

            {/* 공고 상세 모달 */}
            {selectedJob && (
                <JobDetailModal
                    job={selectedJob}
                    onClose={handleCloseModal}
                />
            )}
        </div>
    );
};

export default JobPostings;
