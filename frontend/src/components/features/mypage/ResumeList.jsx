import React, { useEffect, useState } from 'react';
import { FileText, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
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

const ResumeItem = ({ item }) => { // Changed props to 'item'
    const navigate = useNavigate(); // Added useNavigate hook

    // "회사명 - 직무" 형태에서 직무만 추출하는 로직 (UI용)
    const companyName = item.jobPosting ? item.jobPosting.companyName : '';
    const displayName = (item.name && item.name.includes(`${companyName} - `))
        ? item.name.replace(`${companyName} - `, '')
        : item.name;

    const handleNavigate = () => {
        navigate('/cover-letter/write', {
            state: {
                coverLetterId: item.coverLetterId,
                job: item.jobPosting
            }
        });
    };

    return (
        <div
            onClick={handleNavigate}
            className="
                relative group
                bg-[#27272A] 
                rounded-xl 
                p-5 
                flex items-center justify-between 
                transition-all duration-300 ease-out
                hover:-translate-y-1 hover:shadow-xl
                border border-zinc-700 hover:border-zinc-500
                cursor-pointer
                overflow-hidden
            "
        >
            <div className="flex flex-col gap-1 flex-1 min-w-0 pr-12 z-10">
                <h4 className="text-lg font-bold text-white group-hover:text-zinc-200 transition-colors truncate">
                    {companyName} - {displayName}
                </h4>
                <p className="text-xs text-zinc-500 font-medium">
                    마지막 수정: {new Date(item.modifiedAt).toLocaleDateString()}
                </p>
            </div>

            <div
                className="
                    px-4 py-1.5 
                    rounded-full 
                    border border-zinc-600 
                    text-xs text-zinc-400 
                    font-medium
                    transition-colors duration-300
                    group-hover:bg-white group-hover:text-black group-hover:border-white
                    z-10 text-nowrap
                "
            >
                이어서 작성
            </div>

            {/* Dog-ear Effect Container */}
            <div className="absolute top-0 right-0 z-20 pointer-events-none">
                {/* 1. The 'Hole' (Black Triangle covering the card corner) */}
                <div className="
                    absolute top-0 right-0
                    w-0 h-0
                    border-t-[0px] border-l-[0px] border-t-black border-l-transparent border-solid
                    transition-all duration-300 ease-out
                    group-hover:border-t-[20px] group-hover:border-l-[20px]
                " />

                {/* 2. The 'Flap' (Gray Triangle folding over) */}
                <div className="
                    absolute top-0 right-0
                    w-0 h-0
                    border-b-[0px] border-r-[0px] border-b-zinc-500 border-r-transparent border-solid
                    transition-all duration-300 ease-out
                    group-hover:border-b-[20px] group-hover:border-r-[20px]
                    drop-shadow-lg
                " />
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
        return <div className="p-4 text-center text-gray-500 text-sm">로딩 중...</div>;
    }

    return (
        <div className="w-full">
            {/* Header */}
            <div className="flex items-center justify-between mb-4 p-3 px-1">
                <div className="flex items-center gap-2">
                    <FileText className="text-gray-400" size={20} />
                    <h3 className="text-lg font-bold text-gray-200">
                        작성 중인 자기소개서 <span className="text-gray-500 ml-1 text-sm font-normal">{resumes.length}개 진행중</span>
                    </h3>
                </div>
                <Link to="/cover-letters" className="text-xs text-gray-500 flex items-center gap-1 hover:text-white transition-colors">
                    더보기 <ArrowRight size={12} />
                </Link>
            </div>

            {/* List */}
            <div className="flex flex-col gap-3">
                {resumes.length === 0 ? (
                    <div className="text-center py-8 bg-[#27272A] border border-zinc-700 rounded-lg text-gray-500 text-sm">
                        작성 중인 자기소개서가 없습니다.
                    </div>
                ) : (
                    resumes.map(resume => (
                        <ResumeItem
                            key={resume.coverLetterId}
                            item={resume}
                        />
                    ))
                )}
            </div>
        </div>
    );
};

export default ResumeList;
