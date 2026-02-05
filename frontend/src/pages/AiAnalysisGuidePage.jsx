import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Joyride, { STATUS, ACTIONS, EVENTS } from 'react-joyride';

const AiAnalysisGuidePage = () => {
    const navigate = useNavigate();
    const [run, setRun] = useState(true);
    const [stepIndex, setStepIndex] = useState(0);
    const [selectedRepo, setSelectedRepo] = useState('A');

    const steps = [
        { target: '.guide-date', content: '리포트가 생성된 날짜로 제목이 생성됩니다. \n 레포트 이름은 목록에서 수정 가능합니다.', placement: 'bottom', disableBeacon: true },
        { target: '.guide-repo-select', content: '분석된 레포지토리를 전환하여 볼 수 있습니다.', placement: 'bottom' },
        { target: '.guide-profile', content: '전체 레포지토리를 종합한 프로필 요약입니다.', placement: 'right' },
        { target: '.guide-summary', content: '선택된 레포지토리의 한줄 요약입니다.', placement: 'left' },
        { target: '.guide-techstack', content: '선택된 레포지토리의 기술 스택입니다.', placement: 'left' },
        { target: '.guide-features', content: 'AI가 분석한 핵심 기능과 구현 방법입니다.', placement: 'top' },
        { target: '.guide-collaboration', content: '커밋 패턴을 분석한 협업 스타일입니다.', placement: 'top' },
        { target: '.guide-improvement', content: '더 나은 개발자가 되기 위한 AI의 제언입니다.', placement: 'top' },
        { target: '.guide-jobs', content: '역량에 맞는 채용 공고 추천입니다. \n더보기를 클릭하면 더 많은 공고를 볼 수 있습니다.', placement: 'right' }
    ];

    const goToNextStep = () => {
        if (stepIndex < steps.length - 1) {
            setStepIndex(stepIndex + 1);
        } else {
            setRun(false);
        }
    };

    useEffect(() => {
        if (!run) return;
        const handleClick = (e) => {
            if (e.target.closest('[class*="react-joyride"]') || e.target.closest('.repo-btn')) return;
            goToNextStep();
        };
        const handleKeyPress = (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goToNextStep(); }
            if (e.key === 'Escape') navigate('/ai-reports');
        };
        const timer = setTimeout(() => {
            document.addEventListener('click', handleClick);
            document.addEventListener('keydown', handleKeyPress);
        }, 100);
        return () => {
            clearTimeout(timer);
            document.removeEventListener('click', handleClick);
            document.removeEventListener('keydown', handleKeyPress);
        };
    }, [stepIndex, run, navigate]);

    const handleJoyrideCallback = (data) => {
        const { status, action, index, type } = data;
        if (type === EVENTS.STEP_AFTER && action !== ACTIONS.CLOSE) {
            const nextIndex = index + (action === ACTIONS.PREV ? -1 : 1);
            if (nextIndex >= 0 && nextIndex < steps.length) setStepIndex(nextIndex);
        }
        if ([STATUS.FINISHED, STATUS.SKIPPED].includes(status)) {
            setRun(false);
        }
    };

    return (
        <div className="min-h-screen bg-black">
            <Joyride
                steps={steps}
                run={run}
                stepIndex={stepIndex}
                continuous={true}
                showProgress={true}
                showSkipButton={true}
                callback={handleJoyrideCallback}
                disableOverlayClose={true}
                locale={{ next: '다음', back: '이전', close: '닫기', last: '완료', skip: '건너뛰기' }}
                styles={{
                    options: { primaryColor: '#DBF06D', backgroundColor: '#000', textColor: '#FFF', zIndex: 10002 },
                    buttonNext: { backgroundColor: '#DBF06D', color: '#000', borderRadius: '4px', fontSize: '14px', fontWeight: 'bold' },
                }}
            />

            <div className="max-w-[1000px] mx-auto px-5 py-8">
                <div className="flex items-center justify-between mb-6">
                    <h1 className="text-2xl font-bold text-white">AI 분석 리포트 가이드</h1>
                    <button
                        onClick={() => navigate('/ai-reports')}
                        className="px-4 py-2 bg-white text-black rounded-md hover:bg-gray-200 transition-colors"
                    >
                        목록으로 돌아가기
                    </button>
                </div>

                <div className="flex gap-5 mb-5">
                    <div className="guide-date w-[280px] bg-white text-black px-5 py-3 rounded-md text-base font-bold">
                        2026-02-04 16:41:55
                    </div>
                    <div className="guide-repo-select flex gap-2.5">
                        {['A', 'B', 'C'].map(r => (
                            <div
                                key={r}
                                className="repo-btn w-12 h-12 rounded-md flex items-center justify-center text-lg font-bold cursor-pointer"
                                style={{ backgroundColor: selectedRepo === r ? '#DBF06D' : '#FFF', color: '#000' }}
                                onClick={() => setSelectedRepo(r)}
                            >
                                {r}
                            </div>
                        ))}
                    </div>
                    <div className="bg-[#DBF06D] text-black px-6 py-3 rounded-md text-base font-bold w-[400px]">
                        WorkingTitle-daylog
                    </div>
                    <div
                        className="w-12 h-12 bg-white rounded-md flex items-center justify-center text-base font-bold cursor-pointer"
                        onClick={() => { setStepIndex(0); setRun(true); }}
                    >
                        ?
                    </div>
                </div>

                <div className="flex gap-5">
                    <div className="w-[280px] flex flex-col gap-4">
                        <div className="guide-profile bg-[#FFF6B1] rounded-md p-4">
                            <div className="text-[15px] font-bold mb-2.5 text-black">🌱 nneh님의 프로필 요약</div>
                            <div className="text-[13px] leading-relaxed text-black">
                                해당 개발자는 Spring Boot와 Spring Data JPA를 활용하여 회원의 재무 관리 및 목표 저축 서비스 개발에 참여하였습니다. RESTful API 설계 및 구현, 데이터베이스 연동 능력이 우수합니다.
                            </div>
                        </div>
                        <div className="guide-jobs bg-white rounded-md p-4">
                            <div className="flex items-center justify-between mb-2.5">
                                <div className="text-[15px] font-bold text-black">🚀 채용 공고 추천</div>
                                <button className="text-sm text-gray-600 hover:text-black transition-colors">
                                    더보기 →
                                </button>
                            </div>
                            {[0, 1, 2].map(i => (
                                <div key={i} className="py-3 border-b border-gray-200">
                                    <div className="text-sm font-bold text-black">한국정보보호산업협회</div>
                                    <div className="text-xs text-gray-600 mt-1">SI/SM 사업부 | 15일 남음</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="flex-1 flex flex-col gap-4">
                        {/* 한줄 요약 + My Tech Stack 가로 배치 */}
                        <div className="flex gap-4">
                            <div className="guide-summary flex-1 bg-white rounded-md p-4">
                                <div className="text-[15px] font-bold mb-2.5 text-black">📫 한줄 요약</div>
                                <div className="text-[13px] leading-relaxed text-black">
                                    AI 기반 질문 생성 및 소셜 다이어리 플랫폼으로, 사용자 간의 상호작용을 촉진합니다.
                                </div>
                            </div>

                            <div className="guide-techstack flex-1 bg-white rounded-md p-4">
                                <div className="text-[15px] font-bold mb-2.5 text-black">🛠️ My Tech Stack</div>
                                <div className="flex flex-wrap gap-1.5 mt-2.5">
                                    {[
                                        { name: 'Python', url: 'https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=Python&logoColor=white' },
                                        { name: 'AngularJS', url: 'https://img.shields.io/badge/angular.js-DD0031?style=flat-square&logo=angularjs&logoColor=white' },
                                        { name: 'django', url: 'https://img.shields.io/badge/django-092E20?style=flat-square&logo=django&logoColor=white' },
                                        { name: 'MongoDB', url: 'https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=MongoDB&logoColor=white' },
                                        { name: 'PyCharm', url: 'https://img.shields.io/badge/PyCharm-000000?style=flat-square&logo=PyCharm&logoColor=white' },
                                        { name: 'Node.js', url: 'https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=Node.js&logoColor=white' },
                                        { name: 'Git', url: 'https://img.shields.io/badge/Git-F05032?style=flat-square&logo=git&logoColor=white' },
                                        { name: 'Apache Tomcat', url: 'https://img.shields.io/badge/Apache Tomcat-F8DC75?style=flat-square&logo=apachetomcat&logoColor=black' },
                                    ].map((tech, i) => (
                                        <img
                                            key={i}
                                            src={tech.url}
                                            alt={tech.name}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="guide-features bg-white rounded-md p-5 min-h-[300px]">
                            <div className="text-[15px] font-bold mb-2.5 text-black">💡 핵심 기능 설명</div>
                            <div className="text-[13px] leading-relaxed text-black">
                                <strong>주요 기능: AI 기반 질문 생성</strong><br />
                                • 설명: 사용자의 일상 기록을 위한 질문을 AI가 생성<br />
                                • 구현: OpenAI API 사용<br />
                                • 가치: AI 모델과 API 통합 능력 보여줌<br />
                                <br />
                                <strong>기능명: 게시글 및 댓글 관리</strong><br />
                                • 기능 설명: 사용자가 게시글과 댓글을 작성하고 관리할 수 있는 기능<br />
                                • 구현 방법: Django REST Framework를 통해 API를 제공하여 게시글과 댓글 CRUD 작업을 수행<br />
                                • 직무 가치: RESTful API 설계 및 데이터베이스 모델링 능력을 보여줌
                            </div>
                        </div>

                        <div className="guide-collaboration bg-white rounded-md p-4">
                            <div className="text-[15px] font-bold mb-2.5 text-black">👨🏻‍💻 협업 유형: 다인 협업</div>
                            <div className="text-[13px] leading-relaxed text-black">
                                커밋 메시지가 명확하며 팀원들과 협업이 원활합니다. 일관된 커밋 패턴을 유지합니다.
                            </div>
                        </div>

                        <div className="guide-improvement bg-white rounded-md p-4">
                            <div className="text-[15px] font-bold mb-2.5 text-black">📊 개선 방향</div>
                            <div className="text-[13px] leading-relaxed text-black">
                                • 입력 유효성 검사 로직 분리하여 재사용성 향상<br />
                                • 예외 처리 로직 통합으로 코드 중복 제거<br />
                                • API 문서화를 통해 사용자 친절성 개선
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AiAnalysisGuidePage;
