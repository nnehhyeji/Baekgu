import React, { useEffect, useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { getJobPostingsInFolder } from '../api/bookmarkApi';
import JobCard from '../components/features/jobs/JobCard';
import JobDetailModal from '../components/features/jobs/JobDetailModal';
import { ArrowLeft, Bookmark } from 'lucide-react';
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
                    id: item.jobPostingId || item.id, // JobDetailModal에서 사용할 ID
                    company: item.companyName,
                    title: item.recruitTitle || item.jobTitle,
                    image: item.companyImage || jobDetailImg,
                    tags: generateTags(item)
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
        const tags = [];
        if (item.region) tags.push(item.region);
        if (item.employmentType) tags.push(item.employmentType);
        if (item.experienceLevel) tags.push(item.experienceLevel);

        // 데이터가 부족할 경우 날짜라도 표시
        if (tags.length === 0 && item.employmentEndDate) {
            tags.push(`~${item.employmentEndDate.split('T')[0]}`);
        }

        return tags;
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                {/* 헤더 섹션 */}
                <div className="flex items-center gap-4 mb-8">
                    <button
                        onClick={() => navigate('/mypage')}
                        className="p-2 hover:bg-white rounded-full transition-colors"
                    >
                        <ArrowLeft size={24} className="text-gray-600" />
                    </button>
                    <div>
                        <div className="flex items-center gap-2 text-blue-600 mb-1">
                            <Bookmark size={16} />
                            <span className="text-sm font-medium">나의 북마크</span>
                        </div>
                        <h1 className="text-2xl font-bold text-gray-900">{folderName}</h1>
                    </div>
                </div>

                {/* 콘텐츠 섹션 */}
                {loading ? (
                    <div className="flex justify-center items-center h-64">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                ) : jobs.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {jobs.map((job) => (
                            <JobCard
                                key={job.id}
                                job={job}
                                onClick={() => setSelectedJob(job)}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center h-64 text-gray-400 bg-white rounded-lg border border-gray-200">
                        <Bookmark size={48} className="text-gray-300 mb-4" />
                        <p className="text-lg">보관된 공고가 없습니다.</p>
                        <button
                            onClick={() => navigate('/job-postings')}
                            className="mt-4 text-primary hover:underline"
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
