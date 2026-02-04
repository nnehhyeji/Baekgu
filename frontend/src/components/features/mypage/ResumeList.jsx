import React, { useEffect, useState } from 'react';
import { FileText, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getCoverLetters } from '../../../api/coverLetterApi';

// Helper: Calculate relative time (duplicated for now to keep component self-contained)
const getRelativeTime = (dateString) => {
    if (!dateString) return '-';
    const now = new Date();
    const past = new Date(dateString);
    const diffMS = now - past;
    const diffMins = Math.floor(diffMS / (1000 * 60));
    const diffHours = Math.floor(diffMS / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMS / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return '방금 전';
    if (diffMins < 60) return `${diffMins}분 전`;
    if (diffHours < 24) return `${diffHours}시간 전`;
    if (diffDays < 7) return `${diffDays}일 전`;
    return past.toLocaleDateString();
};

const ResumeItem = ({ id, name, company, job, time, jobPosting }) => {
    // "회사명 - 직무" 형태에서 직무만 추출하는 로직 (UI용)
    const displayName = (name && name.includes(`${company} - `))
        ? name.replace(`${company} - `, '')
        : name;

    return (
        <div className="relative group">
            <div className="
                bg-white border border-gray-200 rounded-lg p-5 flex items-center justify-between 
                transition-all duration-300 transform 
                group-hover:-translate-y-1 group-hover:shadow-[0_4px_20px_rgba(0,0,0,0.08)]
                relative overflow-hidden
            ">
                <div className="flex flex-col gap-1 flex-1 min-w-0 mr-4">
                    <h4 className="text-lg font-bold text-gray-800 group-hover:text-black transition-colors truncate">
                        {company} - {displayName}
                    </h4>
                    <p className="text-xs text-gray-400">마지막 수정: {time}</p>
                </div>

                <Link
                    to="/cover-letter/write"
                    state={{ coverLetterId: id, job: jobPosting }}
                    className="px-4 py-1.5 rounded-full border border-gray-300 text-sm text-gray-600 hover:bg-black hover:text-white hover:border-black transition-colors z-10"
                >
                    이어서 작성
                </Link>

                <div
                    className="
                        absolute top-0 right-0 
                        w-0 h-0 
                        bg-gradient-to-bl from-[#f9fafb] to-white
                        border-l border-b border-gray-100
                        rounded-bl-xl
                        shadow-[ -2px 2px 4px rgba(0,0,0,0.05) ]
                        transition-all duration-300 ease-out
                        group-hover:w-10 group-hover:h-10
                        z-20
                    "
                />
            </div>
        </div>
    );
};

const ResumeList = () => {
    const [resumes, setResumes] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchResumes = async () => {
            try {
                // 작성 중인 자소서 기준, 최근 수정일순으로 3개 조회
                // status: 'WRITING' 필터링 추가
                const params = {
                    page: 0,
                    size: 3,
                    sortBy: 'modifiedAt',
                    sortDirection: 'desc',
                    status: 'WRITING'
                };
                const response = await getCoverLetters(params);
                if (response.data && response.data.coverLetters) {
                    setResumes(response.data.coverLetters);
                }
            } catch (error) {
                console.error("자소서 목록 로딩 실패:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchResumes();
    }, []);

    if (loading) {
        return <div className="p-4 text-center text-gray-400 text-sm">로딩 중...</div>;
    }

    return (
        <div className="w-full">
            {/* Header */}
            <div className="flex items-center justify-between mb-4 bg-gray-50 p-3 rounded-md">
                <div className="flex items-center gap-2">
                    <FileText className="text-gray-600" size={20} />
                    <h3 className="text-lg font-bold text-gray-800">작성 중인 자기소개서</h3>
                </div>
                <Link to="/cover-letters" className="text-xs text-gray-500 flex items-center gap-1 hover:text-black">
                    더보기 <ArrowRight size={12} />
                </Link>
            </div>

            {/* List */}
            <div className="flex flex-col gap-3">
                {resumes.length === 0 ? (
                    <div className="text-center py-8 bg-gray-50 rounded-lg text-gray-400 text-sm">
                        작성 중인 자기소개서가 없습니다.
                    </div>
                ) : (
                    resumes.map(resume => (
                        <ResumeItem
                            key={resume.coverLetterId}
                            id={resume.coverLetterId}
                            name={resume.name}
                            company={resume.jobPosting.companyName}
                            job={resume.jobPosting.jobRole} // 직무 정보가 jobRole에 있다고 가정 (확인 필요시 jobPosting 객체 전체 활용)
                            jobPosting={resume.jobPosting}
                            time={getRelativeTime(resume.modifiedAt)}
                        />
                    ))
                )}
            </div>
        </div>
    );
};

export default ResumeList;
