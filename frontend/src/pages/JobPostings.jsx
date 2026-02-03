
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import JobCard from '../components/features/jobs/JobCard';
import JobFilter from '../components/features/jobs/JobFilter';
import JobDetailModal from '../components/features/jobs/JobDetailModal';
import { searchJobPostings, getJobPostingDetail } from '../api/jobApi';
import { getRecommendedJobs } from '../api/aiApi'; // 추천 공고 API 추가
import jobDetailImg from '../assets/job_detail_example.png';
import {
    convertCompanyType,
    convertCareerType,
    convertToCompanyTypeEnum,
    convertToRecruitTypeEnum
} from '../utils/jobUtils';

const JobPostings = () => {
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

            // 1. 추천 공고 모드 (sort=recommendation)
            if (sortParam === 'recommendation') {
                // 필터 무시하고 추천 공고만 조회 (또는 필터 적용 여부 정책 결정 필요 - 우선 단순 조회)
                const response = await getRecommendedJobs();
                // Response Structure: { data: { bookmarks: [...] } } (AiAnalysisResult 참고)

                // 데이터 매핑
                if (response?.data?.bookmarks) {
                    const mappedJobs = response.data.bookmarks.map(job => ({
                        id: job.jobPostingId,
                        company: job.companyName,
                        title: job.recruitTitle,
                        image: job.companyImage || jobDetailImg,
                        companyType: job.companyType || 'KAKAO', // 기본값 매핑 필요할 수 있음
                        careerType: job.employmentType === 'new' ? 'NEW' : 'EXPERIENCED', // 예시 매핑
                        // 추천 공고 API 응답이 기존 검색 API와 필드명이 다를 수 있으므로 매핑 주의
                        ...job
                    }));
                    setJobs(mappedJobs);
                } else {
                    setJobs([]);
                }

            } else {
                // 2. 일반 검색 모드
                const apiParams = {
                    keyword: filterParams.keyword,
                    companyType: convertToCompanyTypeEnum(filterParams.companyType),
                    careerType: convertToRecruitTypeEnum(filterParams.recruitType),
                    excludeEndDate: true
                };

                const response = await searchJobPostings(apiParams);
                data = response; // searchJobPostings returns response.data usually? check api/jobApi check needed
                // searchJobPostings 구현 확인: return response.data

                if (data && data.jobPostingResponseDtos) {
                    const mappedJobs = data.jobPostingResponseDtos.map(job => ({
                        ...job,
                        id: job.postingId,
                        company: job.companyName,
                        title: job.recruitTitle,
                        image: job.recruitImage || jobDetailImg,
                    }));
                    setJobs(mappedJobs);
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
        <div className="min-h-screen bg-white pb-20">
            {/* 히어로 섹션 */}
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
