import React from 'react';

const RepoDetailPanel = ({ repoDetail, detailLoading }) => {
    // Tech Stack Badge Generator
    const getTechBadgeUrl = (tech) => {
        if (!tech) return '';
        const lowerTech = tech.toLowerCase();

        // Common technology mappings to match colors/icons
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

    // Helper to parse collaboration style data
    const getCollaborationData = (style) => {
        if (!style) return null;

        let data = {};
        if (typeof style === 'object') {
            data = style;
        } else {
            try {
                data = JSON.parse(style);
            } catch (e) {
                // Regex handles the "pseudo-JSON" string format if necessary
                const typeMatch = style.match(/collaboration_type:\s*([^\[\n,]+)/);
                const readabilityMatch = style.match(/readability:\s*([^,\n]+)/);
                const conventionMatch = style.match(/convention_usage:\s*([^,\n]+)/);

                return {
                    type: typeMatch?.[1]?.trim() || '정보 없음',
                    readability: readabilityMatch?.[1]?.trim() || '정보 없음',
                    convention: conventionMatch?.[1]?.trim() || '정보 없음'
                };
            }
        }

        return {
            type: data.collaboration_type || data.collaborationType || '정보 없음',
            readability: data.readability || data.commit_message_quality?.readability || '정보 없음',
            convention: data.convention_usage || data.commit_message_quality?.convention_usage || data.convention || '정보 없음'
        };
    };

    if (detailLoading) {
        return (
            <div className="flex-1 bg-white/5 rounded-md flex items-center justify-center min-h-[500px]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#DBF06D]"></div>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col gap-4 min-w-0 overflow-y-auto pr-2 premium-scrollbar">
            <div className="flex gap-4">
                <div className="flex-1 bg-white rounded-md p-4 text-black">
                    <div className="text-[15px] font-bold mb-2.5">📫 한줄 요약</div>
                    <div className="text-[13px] leading-relaxed">
                        {repoDetail?.description || '설명이 없습니다.'}
                    </div>
                </div>

                <div className="flex-1 bg-white rounded-md p-4 text-black">
                    <div className="text-[15px] font-bold mb-2.5">🛠️ Tech Stack</div>
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                        {repoDetail?.language && (
                            <img
                                src={getTechBadgeUrl(repoDetail.language)}
                                alt={repoDetail.language}
                                className="h-[20px]"
                            />
                        )}
                        {repoDetail?.frameworks?.map((fw, i) => (
                            <img
                                key={i}
                                src={getTechBadgeUrl(fw)}
                                alt={fw}
                                className="h-[20px]"
                            />
                        ))}
                        {!repoDetail?.language && !repoDetail?.frameworks?.length && (
                            <div className="text-xs text-gray-400">기술 스택 정보가 없습니다.</div>
                        )}
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-md p-5 text-black h-fit">
                <div className="text-[15px] font-bold mb-3">💡 핵심 기능 설명</div>
                <div className="text-[13px] leading-relaxed space-y-4">
                    {repoDetail?.core_features.length > 0 ? (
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
                <div className="text-[15px] font-bold mb-2.5">
                    👨🏻‍💻 협업 스타일 : {getCollaborationData(repoDetail?.collaboration_style)?.type}
                </div>
                <div className="text-[13px] leading-relaxed space-y-1.5 text-gray-700">
                    {repoDetail?.collaboration_style ? (
                        <>
                            <div className="flex gap-1.5">
                                <span className="shrink-0 font-bold">• 가독성:</span>
                                <span className="flex-1">{getCollaborationData(repoDetail.collaboration_style).readability}</span>
                            </div>
                            <div className="flex gap-1.5">
                                <span className="shrink-0 font-bold">• 컨벤션 준수 여부:</span>
                                <span className="flex-1">{getCollaborationData(repoDetail.collaboration_style).convention}</span>
                            </div>
                        </>
                    ) : (
                        <div className="text-gray-400">데이터가 없습니다.</div>
                    )}
                </div>
            </div>

            <div className="bg-white rounded-md p-4 text-black">
                <div className="text-[15px] font-bold mb-2.5">📊 개선 방향</div>
                <div className="text-[13px] leading-relaxed whitespace-pre-wrap">
                    {Array.isArray(repoDetail?.improvements)
                        ? repoDetail.improvements.map((imp, i) => `• ${imp}`).join('\n')
                        : repoDetail?.improvements || '요청된 개선 사항이 없습니다.'}
                </div>
            </div>
        </div>
    );
};

export default RepoDetailPanel;
