import React, { useEffect, useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { getJobPostingsInFolder } from '../api/bookmarkApi';
import JobCard from '../components/features/jobs/JobCard';
import JobDetailModal from '../components/features/jobs/JobDetailModal';
import { ArrowLeft, Bookmark } from 'lucide-react';
import { convertCompanyType, convertCareerType, convertEmploymentType } from '../utils/jobUtils';
import jobDetailImg from '../assets/job_detail_example.png';

const BookmarkFolderPage = () => {
    const { folderId } = useParams();
    const location = useLocation();
    const navigate = useNavigate();

    // 네비게이션 state로 전달받은 폴더 이름 사용 (없으면 기본값)
    const folderName = location.state?.folderName || '북마크 폴더';

    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedJob, setSelectedJob] = useState(null);

    useEffect(() => {
        const fetchJobs = async () => {
            if (!folderId) return;

            setLoading(true);
            try {
                const data = await getJobPostingsInFolder(folderId);
                const list = data.bookmarks || [];

                // JobCard 형식에 맞춰 매핑
                const mappedJobs = list.map(item => ({
                    ...item,
                    // 사용자 제공 JSON 기반: jobPostingId가 주된 ID
                    id: item.jobPostingId || item.id,
                    company: item.companyName,
                    title: item.recruitTitle || item.jobTitle,
                    image: item.companyImage || jobDetailImg,
                    // 백엔드 명세에 맞춤: fallback 제거하고 직접 필드 사용
                    companyType: item.companyType,
                    careerType: item.careerType,
                    tags: generateTags({
                        ...item,
                        companyType: item.companyType,
                        careerType: item.careerType
                    })
                }));

                setJobs(mappedJobs);
            } catch (error) {
                console.error("북마크 공고 조회 실패:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchJobs();
    }, [folderId]);

    // 태그 생성 헬퍼
    const generateTags = (item) => {
        const tags = [
            convertCompanyType(item.companyType),
            convertCareerType(item.careerType) || convertCareerType(item.recruitType)
        ];

        // 만약 둘 다 비어있다면 제목에서 유추하거나 employmentType 사용 시도
        if (tags.filter(Boolean).length === 0) {
            if (item.employmentType) tags.push(convertEmploymentType(item.employmentType));
            if (item.recruitTitle?.includes('신입')) tags.push('신입');
            else if (item.recruitTitle?.includes('경력')) tags.push('경력');
        }

        return tags.filter(Boolean);
    };

    return (
        <div className="min-h-screen bg-black">
            <div className="w-full max-w-[1100px] mx-auto px-8 py-8">
                {/* 헤더 섹션 */}
                <div className="flex items-center gap-4 mb-8">
                    <button
                        onClick={() => navigate('/mypage')}
                        className="p-2 hover:bg-white rounded-full transition-colors"
                    >
                        <ArrowLeft size={24} className="text-gray-600" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-white">{folderName}</h1>
                    </div>
                </div>

                {/* 콘텐츠 섹션 */}
                {loading ? (
                    <div className="flex justify-center items-center h-64">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                ) : jobs.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-12">
                        {jobs.map((job) => (
                            <JobCard
                                key={job.id}
                                job={job}
                                onClick={() => setSelectedJob(job)}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center h-64 text-gray-400 bg-brand-black rounded-lg border border-gray-800">
                        <div className="flex items-center gap-2 mb-2">
                            <Bookmark size={24} className="text-gray-500" />
                            <p className="text-lg">보관된 공고가 없습니다.</p>
                        </div>
                        <button
                            onClick={() => navigate('/job-postings')}
                            className="mt-2 text-brand-lime hover:underline"
                        >
                            채용공고 둘러보기
                        </button>
                    </div>
                )}
            </div>

            {/* 공고 상세 모달 */}
            {selectedJob && (
                <JobDetailModal
                    job={selectedJob}
                    isOpen={!!selectedJob}
                    onClose={() => setSelectedJob(null)}
                />
            )}
        </div>
    );
};

export default BookmarkFolderPage;
