import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import JobCard from '../components/features/jobs/JobCard';
import JobFilter from '../components/features/jobs/JobFilter';
import JobDetailModal from '../components/features/jobs/JobDetailModal';
import { searchJobPostings } from '../api/jobApi';
import jobDetailImg from '../assets/job_detail_example.png'; // 기본 이미지 import
import {
    convertCompanyType,
    convertCareerType,
    convertToCompanyTypeEnum,
    convertToRecruitTypeEnum
} from '../utils/jobUtils';

const JobPostings = () => {
    // 공고 목록 상태
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(false);

    // 선택된 공고 상태 (모달용)
    const [selectedJob, setSelectedJob] = useState(null);
    const [searchParams, setSearchParams] = useSearchParams();

    // 필터 상태
    const [filterParams, setFilterParams] = useState({
        keyword: '',
        companyType: null,
        recruitType: null // careerType -> recruitType
    });

    // API 호출 함수
    const fetchJobs = async () => {
        setLoading(true);
        try {
            const apiParams = {
                keyword: filterParams.keyword,
                companyType: convertToCompanyTypeEnum(filterParams.companyType),
                careerType: convertToRecruitTypeEnum(filterParams.recruitType) // 백엔드 파라미터명(careerType)은 유지, 값은 recruitType에서 가져옴
            };

            const data = await searchJobPostings(apiParams);

            // 데이터가 있으면 매핑 (postingId -> id 등으로 변환하여 통일)
            if (data && data.jobPostingResponseDtos) {
                const mappedJobs = data.jobPostingResponseDtos.map(job => ({
                    ...job,
                    id: job.postingId, // UI 컴포넌트들이 id를 기대하므로 매핑
                    company: job.companyName, // JobCard 호환용
                    title: job.recruitTitle,  // JobCard 호환용
                    // 이미지 매핑: 공고 이미지 -> 기본 이미지 (회사 이미지는 썸네일로 부적절할 수 있음)
                    image: job.recruitImage || jobDetailImg,
                }));
                setJobs(mappedJobs);
            } else {
                setJobs([]);
            }
        } catch (error) {
            console.error('Failed to fetch jobs:', error);
            setJobs([]);
        } finally {
            setLoading(false);
        }
    };

    // 필터나 검색어가 변경될 때마다 API 호출
    useEffect(() => {
        fetchJobs();
    }, [filterParams]);

    // URL 파라미터(jobId)가 변경되거나, jobs 목록이 로드되면 선택된 공고(모달용) 업데이트
    useEffect(() => {
        const jobId = searchParams.get('jobId');
        if (jobId && jobs.length > 0) {
            const job = jobs.find(j => j.id === parseInt(jobId));
            if (job) {
                setSelectedJob(job);
            }
        } else {
            setSelectedJob(null);
        }
    }, [searchParams, jobs]);


    // 검색 핸들러 (JobFilter에서 호출)
    const handleSearch = (keyword) => {
        setFilterParams(prev => ({ ...prev, keyword }));
    };

    // 필터 변경 핸들러
    const handleFilterChange = (type, value) => {
        // JobFilter에서 넘어오는 name: 'company' (기업형태), 'recruit' (경력구분)
        if (type === 'company') {
            setFilterParams(prev => ({ ...prev, companyType: value === 'All' ? null : value }));
        } else if (type === 'recruit') {
            // recruit -> recruitType으로 매핑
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
        <div className="min-h-screen bg-white pb-20">
            {/* 히어로 섹션 (상단 배너) */}
            <div className="bg-[#CFD8A9] w-full py-20 px-8 mb-12">
                <div className="max-w-[1400px] mx-auto">
                    <h1 className="text-3xl font-serif font-bold text-gray-900 mb-2">
                        Baekgu 공고 추천
                    </h1>
                    <p className="text-xl text-gray-800">
                        쌓아온 시간이 가장 밝게 빛날 수 있는 곳으로 연결합니다.
                    </p>
                </div>
            </div>

            <div className="max-w-[1400px] mx-auto px-8">
                {/* 필터 영역 */}
                <div className="flex justify-center mb-12">
                    <JobFilter onSearch={handleSearch} onFilterChange={handleFilterChange} />
                </div>

                {/* 공고 카운트 */}
                <div className="mb-6">
                    <p className="text-sm text-black">
                        <span className="text-[#A0AB66] font-bold">{jobs.length}</span>개의 포지션이 열려있어요.
                    </p>
                </div>

                {/* 공고 그리드 리스트 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-12">
                    {loading ? (
                        <div className="col-span-full py-20 text-center text-gray-400">Loading...</div>
                    ) : jobs.length > 0 ? (
                        jobs.map((job) => (
                            <JobCard
                                key={job.id}
                                job={{
                                    ...job,
                                    // Tags: 기업형태, 채용형태(경력구분)
                                    tags: [convertCompanyType(job.companyType), convertCareerType(job.careerType)].filter(Boolean)
                                }}
                                onClick={() => handleJobClick(job)}
                            />
                        ))
                    ) : (
                        <div className="col-span-full py-20 text-center text-gray-500">
                            검색 결과가 없습니다.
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
