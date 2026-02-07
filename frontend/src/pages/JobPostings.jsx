
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import JobCard from '../components/features/jobs/JobCard';
import JobFilter from '../components/features/jobs/JobFilter';

import JobDetailModal from '../components/features/jobs/JobDetailModal';
import HeroSection from '../components/features/jobs/HeroSection';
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
        <div className="min-h-screen bg-black pb-20 font-sans selection:bg-brand-lime selection:text-black overflow-x-hidden">
            <HeroSection user={user} />

            {/* 메인 컨텐츠 영역 - 너비 1100px로 축소 및 상단 여백 축소 */}

            {/* 메인 컨텐츠 영역 - 너비 1100px로 축소 및 상단 여백 축소 */}
            <div className="w-full max-w-[1100px] mx-auto px-8 flex flex-col gap-6 mt-[8px]">
                {/* 필터 바 */}
                <div className='flex justify-end'>
                    <JobFilter onSearch={handleSearch} onFilterChange={handleFilterChange} />
                </div>

                {/* 공고 카운트 */}
                <div className="font-['Wix_Madefor_Text'] text-[15px] leading-tight">
                    <span className="font-bold text-brand-lime">{jobs.length}</span>
                    <span className="font-normal text-white">개의 포지션이 열려있어요.</span>
                </div>

                {/* 공고 그리드 리스트 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-5 gap-x-6 gap-y-12">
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
