import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import Button from '../components/common/Button';
import { getAiAnalysisDetail, getAiAnalysisSummaryList, getCustomRecommendedJobs, getSingleAnalysisDetail } from '../api/aiApi';
import AiAnalysisLoading from './AiAnalysisLoading';



const AiRepoAnalysisResult = () => {
    const { id, repoId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuthStore();
    const [selectedRepoId, setSelectedRepoId] = useState(repoId);
    const [repoDetail, setRepoDetail] = useState(null);
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedJob, setSelectedJob] = useState(null);

    useEffect(() => {
        const fetchAllData = async () => {
            setLoading(true);
            try {
                // Fetch repo detail, global report info, summary list, and jobs for full context
                const [repoRes, detailRes, summaryRes, jobsRes] = await Promise.allSettled([
                    getSingleAnalysisDetail(selectedRepoId),
                    getAiAnalysisDetail(id),
                    getAiAnalysisSummaryList(id),
                    getCustomRecommendedJobs(id)
                ]);

                if (repoRes.status === 'fulfilled' && repoRes.value) {
                    const data = repoRes.value.data || repoRes.value;
                    setRepoDetail({
                        id: data.id,
                        name: data.repo || data.name || data.repoName || '분석된 프로젝트',
                        description: data.projectSubject || data.description,
                        language: data.language,
                        frameworks: Array.isArray(data.frameworks) ? data.frameworks : [],
                        collaboration_style: data.collaborationStyle || data.collaboration_style,
                        core_features: data.coreFeatures?.coreFeatureList || data.core_features || [],
                        improvements: data.improvementSuggestions || data.improvements
                    });
                }

                const summaryList = summaryRes.status === 'fulfilled' && summaryRes.value
                    ? (summaryRes.value.data?.singleAnalysisSummaryList || summaryRes.value.singleAnalysisSummaryList || [])
                    : [];

                const summaryData = summaryList.map(item => ({
                    id: item.id,
                    name: item.repo || item.name
                }));

                const resultData = detailRes.status === 'fulfilled' && detailRes.value ? (detailRes.value.data || detailRes.value) : null;
                const reportName = location.state?.reportTitle
                    || resultData?.data?.customUserReportName
                    || resultData?.customUserReportName
                    || "맞춤 공고 리포트";
                const reason = resultData?.userIdentity || resultData?.data?.userIdentity || "분석 내용이 없습니다.";

                let jobsData = [];
                if (jobsRes.status === 'fulfilled' && jobsRes.value) {
                    const resBody = jobsRes.value.data || jobsRes.value;
                    jobsData = resBody.jobPostings || resBody.bookmarks || resBody.bookmarkResponseDtoList || resBody;
                    if (!Array.isArray(jobsData)) {
                        jobsData = resBody.data ? resBody.data : (Array.isArray(resBody) ? resBody : []);
                    }
                }

                const recommendedJobs = jobsData.map(job => ({
                    id: job.jobPostingId || job.postingId,
                    company: job.companyName,
                    image: job.recruitImage || job.companyImage,
                    title: job.recruitTitle,
                    jobTitle: job.jobTitle,
                    tags: [
                        job.employmentType === 'DATE' && job.employmentEndDate ? `~${new Date(job.employmentEndDate).toLocaleDateString()}` : '상시',
                        job.careerType || (job.recruitTitle && job.recruitTitle.includes('신입') ? '신입' : '경력')
                    ].filter(Boolean),
                }));

                setReport({
                    id: id,
                    name: reportName,
                    date: resultData?.createdAt || resultData?.data?.createdAt ? (resultData?.createdAt || resultData?.data?.createdAt).replace('T', ' ').split('.')[0].replace(/-/g, '.') : "생성일 정보 없음",
                    repos: summaryData,
                    reason: reason,
                    recommendedJobs: recommendedJobs
                });

            } catch (error) {
                console.error("데이터 조회 실패:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchAllData();
    }, [id, selectedRepoId]);

    const getTechBadgeUrl = (tech) => {
        if (!tech) return '';
        const lowerTech = tech.toLowerCase();

        const mappings = {
            python: { color: '3776AB', logo: 'python' },
            javascript: { color: 'F7DF1E', logo: 'javascript' },
            react: { color: '61DAFB', logo: 'react' },
            nodejs: { color: '339933', logo: 'node.js' },
            node: { color: '339933', logo: 'node.js' },
            django: { color: '092E20', logo: 'django' },
            mongodb: { color: '47A248', logo: 'mongodb' },
            git: { color: 'F05032', logo: 'git' },
            java: { color: '007396', logo: 'openjdk' },
            spring: { color: '6DB33F', logo: 'spring' },
            springboot: { color: '6DB33F', logo: 'springboot' },
            mysql: { color: '4479A1', logo: 'mysql' },
            docker: { color: '2496ED', logo: 'docker' },
            html: { color: 'E34F26', logo: 'html5' },
            css: { color: '1572B6', logo: 'css3' },
            typescript: { color: '3178C6', logo: 'typescript' },
            vue: { color: '4FC08D', logo: 'vuedotjs' },
            aws: { color: '232F3E', logo: 'amazonwebservices' },
            github: { color: '181717', logo: 'github' }
        };

        const config = mappings[lowerTech] || { color: 'informational', logo: lowerTech };
        return `https://img.shields.io/badge/${encodeURIComponent(tech)}-${config.color}?style=flat-square&logo=${config.logo}&logoColor=white`;
    };

    const formatCollaborationStyle = (styleObj) => {
        if (!styleObj) return '협업 스타일 분석 정보가 없습니다.';
        if (typeof styleObj === 'string') return styleObj;

        const formatValue = (key, value) => {
            if (value === null || value === undefined) return '';
            if (typeof value === 'object') {
                return Object.entries(value)
                    .map(([subKey, subValue]) => formatValue(subKey, subValue))
                    .join('\n');
            }
            return `${key}: ${value}`;
        };

        return Object.entries(styleObj)
            .map(([key, value]) => {
                if (key === 'commit_message_quality' && typeof value === 'object') {
                    return `[${key}]\n${formatValue('', value).trim()}`;
                }
                return formatValue(key, value);
            })
            .filter(str => str.trim().length > 0)
            .join('\n\n');
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-black">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#DBF06D]"></div>
            </div>
        );
    }

    if (!repoDetail) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-black flex-col gap-4 text-white">
                <p>데이터를 불러올 수 없습니다.</p>
                <Button onClick={() => navigate(`/ai-reports/${id}`)}>돌아가기</Button>
            </div>
        );
    }

    return (
        <div className="h-screen bg-black text-white flex flex-col overflow-hidden">
            <div className="max-w-[1000px] w-full mx-auto px-5 pt-8 flex-1 flex flex-col overflow-hidden">
                <div className="flex items-center justify-between mb-6">
                    <h1 className="text-2xl font-bold">{report?.name}</h1>
                    <button
                        onClick={() => navigate(`/ai-reports/${id}`)}
                        className="px-4 py-2 bg-white text-black rounded-md hover:bg-gray-200 transition-colors font-bold"
                    >
                        전체 리포트 목록
                    </button>
                </div>

                <div className="flex gap-5 mb-5 overflow-x-auto pb-2 scrollbar-hide">
                    <div className="w-[280px] shrink-0 bg-white text-black px-5 py-3 rounded-md text-base font-bold flex items-center justify-center">
                        {report?.name}
                    </div>
                    <div className="flex gap-2.5">
                        {[0, 1, 2].map((idx) => {
                            const r = report?.repos[idx];
                            if (r) {
                                return (
                                    <div
                                        key={r.id}
                                        className={`repo-btn w-12 h-12 rounded-md flex items-center justify-center text-lg font-bold cursor-pointer transition-colors ${String(selectedRepoId) === String(r.id) ? 'bg-[#DBF06D] text-black' : 'bg-white text-black hover:bg-gray-200'
                                            }`}
                                        onClick={() => setSelectedRepoId(String(r.id))}
                                    >
                                        {String.fromCharCode(65 + idx)}
                                    </div>
                                );
                            } else {
                                return (
                                    <div
                                        key={`placeholder-${idx}`}
                                        className="repo-btn w-12 h-12 bg-white/20 text-white/40 rounded-md flex items-center justify-center text-lg font-bold cursor-not-allowed"
                                    >
                                        {String.fromCharCode(65 + idx)}
                                    </div>
                                );
                            }
                        })}
                    </div>
                    <div className="bg-[#DBF06D] text-black px-6 py-3 rounded-md text-base font-bold w-[400px] flex items-center justify-center shrink-0">
                        <span className="truncate">{repoDetail?.name || '프로젝트 상세 분석'}</span>
                    </div>
                    <div
                        className="w-12 h-12 bg-white text-black rounded-md flex items-center justify-center text-xl font-bold cursor-pointer hover:bg-gray-200 transition-colors shrink-0"
                        onClick={() => navigate('/ai-reports/guide')}
                    >
                        ?
                    </div>
                </div>

                <div className="flex gap-5 flex-1 overflow-hidden mb-8">
                    {/* Left Sidebar */}
                    <div className="w-[280px] shrink-0 flex flex-col gap-4">
                        <div className="bg-[#FFF6B1] rounded-md p-4 text-black">
                            <div className="text-[15px] font-bold mb-2.5">🌱 {user?.nickname || '사용자'}님의 프로필 요약</div>
                            <div className="text-[13px] leading-relaxed">
                                {report?.reason}
                            </div>
                        </div>
                        <div className="bg-white rounded-md p-4 text-black">
                            <div className="flex items-center justify-between mb-2.5">
                                <div className="text-[15px] font-bold">🚀 채용 공고 추천</div>
                                <button
                                    onClick={() => navigate('/job-postings?sort=recommendation')}
                                    className="text-sm text-gray-600 hover:text-black transition-colors"
                                >
                                    더보기 →
                                </button>
                            </div>
                            {report?.recommendedJobs.slice(0, 3).map((job, i) => (
                                <div
                                    key={job.id}
                                    className={`py-3 ${i < 2 ? 'border-b border-gray-200' : ''} cursor-pointer hover:bg-gray-50 transition-colors`}
                                    onClick={() => setSelectedJob(job)}
                                >
                                    <div className="text-sm font-bold truncate">{job.company}</div>
                                    <div className="text-xs text-gray-600 mt-1 truncate">{job.title}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Right Main Content */}
                    <div className="flex-1 flex flex-col gap-4 min-w-0 overflow-y-auto pr-2 premium-scrollbar">
                        <div className="flex gap-4">
                            <div className="flex-1 bg-white rounded-md p-4 text-black">
                                <div className="text-[15px] font-bold mb-2.5">📫 한줄 요약</div>
                                <div className="text-[13px] leading-relaxed">
                                    {repoDetail.description || '설명이 없습니다.'}
                                </div>
                            </div>

                            <div className="flex-1 bg-white rounded-md p-4 text-black">
                                <div className="text-[15px] font-bold mb-2.5">🛠️ Tech Stack</div>
                                <div className="flex flex-wrap gap-1.5 mt-2.5">
                                    {repoDetail.language && (
                                        <img
                                            src={getTechBadgeUrl(repoDetail.language)}
                                            alt={repoDetail.language}
                                            className="h-[20px]"
                                        />
                                    )}
                                    {repoDetail.frameworks?.map((fw, i) => (
                                        <img
                                            key={i}
                                            src={getTechBadgeUrl(fw)}
                                            alt={fw}
                                            className="h-[20px]"
                                        />
                                    ))}
                                    {!repoDetail.language && !repoDetail.frameworks?.length && (
                                        <div className="text-xs text-gray-400">기술 스택 정보가 없습니다.</div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-md p-5 text-black h-fit">
                            <div className="text-[15px] font-bold mb-3">💡 핵심 기능 설명</div>
                            <div className="text-[13px] leading-relaxed space-y-4">
                                {repoDetail.core_features.length > 0 ? (
                                    repoDetail.core_features.map((feature, idx) => (
                                        <div key={idx} className={idx !== 0 ? 'mt-6' : ''}>
                                            <div className="font-bold text-[14px] mb-2 text-black">
                                                <strong>주요 기능 {idx + 1}</strong>
                                            </div>
                                            <div className="space-y-1.5 text-[13px] text-gray-700">
                                                <div className="flex gap-1.5">
                                                    <span className="shrink-0 font-bold">• 기능명:</span>
                                                    <span className="flex-1">{feature.featureName}</span>
                                                </div>
                                                <div className="flex gap-1.5">
                                                    <span className="shrink-0 font-bold">• 기능 설명:</span>
                                                    <span className="flex-1">{feature.featureDescription}</span>
                                                </div>
                                                <div className="flex gap-1.5">
                                                    <span className="shrink-0 font-bold">• 구현 방법:</span>
                                                    <span className="flex-1">{feature.implementationMethod}</span>
                                                </div>
                                                <div className="flex gap-1.5">
                                                    <span className="shrink-0 font-bold">• 직무 가치:</span>
                                                    <span className="flex-1">{feature.jobValue}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-gray-400">데이터가 없습니다.</div>
                                )}
                            </div>
                        </div>

                        <div className="bg-white rounded-md p-4 text-black">
                            <div className="text-[15px] font-bold mb-2.5">👨🏻‍💻 협업 스타일</div>
                            <div className="text-[13px] leading-relaxed">
                                {formatCollaborationStyle(repoDetail.collaboration_style)}
                            </div>
                        </div>

                        <div className="bg-white rounded-md p-4 text-black">
                            <div className="text-[15px] font-bold mb-2.5">📊 개선 방향</div>
                            <div className="text-[13px] leading-relaxed whitespace-pre-wrap">
                                {Array.isArray(repoDetail.improvements)
                                    ? repoDetail.improvements.map((imp, i) => `• ${imp}`).join('\n')
                                    : repoDetail.improvements || '요청된 개선 사항이 없습니다.'}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {selectedJob && (
                <JobDetailModal
                    job={selectedJob}
                    onClose={() => setSelectedJob(null)}
                />
            )}
        </div>
    );
};

export default AiRepoAnalysisResult;
