import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { driver } from "driver.js";
import "driver.js/dist/driver.css";

const steps = [
    { element: '.guide-date', popover: { title: '가이드 시작', description: '리포트가 생성된 날짜로 제목이 생성됩니다.<br />레포트 이름은 목록에서 수정 가능합니다.', side: "bottom", align: 'start' } },
    { element: '.guide-repo-select', popover: { title: '레포지토리 전환', description: '분석된 레포지토리를 전환하여 볼 수 있습니다.', side: "bottom", align: 'start' } },
    { element: '.guide-repo-name', popover: { title: '레포지토리 이름', description: '레포지토리의 이름을 볼 수 있습니다.', side: "bottom", align: 'start' } },
    { element: '.guide-profile', popover: { title: '프로필 요약', description: '전체 레포지토리를 종합한 프로필 요약입니다.', side: "right", align: 'start' } },
    { element: '.guide-summary', popover: { title: '한줄 요약', description: '선택된 레포지토리의 한줄 요약입니다.', side: "left", align: 'start' } },
    { element: '.guide-techstack', popover: { title: '기술 스택', description: '선택된 레포지토리의 기술 스택입니다.', side: "left", align: 'start' } },
    { element: '.guide-features', popover: { title: '핵심 기능', description: 'AI가 분석한 핵심 기능과 구현 방법입니다.', side: "top", align: 'start' } },
    { element: '.guide-collaboration', popover: { title: '협업 스타일', description: '커밋 패턴을 분석한 협업 스타일입니다.', side: "top", align: 'start' } },
    { element: '.guide-improvement', popover: { title: '개선 방향', description: '더 나은 개발자가 되기 위한 AI의 제언입니다.', side: "top", align: 'start' } },
    { element: '.guide-jobs', popover: { title: '채용 추천', description: '역량에 맞는 채용 공고 추천입니다.<br />더보기를 클릭하면 더 많은 공고를 볼 수 있습니다.', side: "right", align: 'start' } }
];

const AiAnalysisGuidePage = () => {
    const navigate = useNavigate();

    useEffect(() => {
        const driverObj = driver({
            showProgress: true,
            animate: true,
            allowClose: true,
            nextBtnText: '다음',
            prevBtnText: '이전',
            doneBtnText: '완료',
            steps: steps,
            onDestroyed: () => {
                navigate(-1);
            }
        });

        driverObj.drive();

        const handleKeyDown = (e) => {
            if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                driverObj.moveNext();
            }
            if (e.key === 'Escape') {
                driverObj.destroy();
                navigate(-1);
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            driverObj.destroy();
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [navigate]);

    const startTour = (e) => {
        if (e) e.stopPropagation();
        const driverObj = driver({
            showProgress: true,
            animate: true,
            nextBtnText: '다음',
            prevBtnText: '이전',
            doneBtnText: '완료',
            steps: steps
        });
        driverObj.drive();
    };

    return (
        <div className="min-h-screen bg-black">

            <div className="max-w-[1000px] mx-auto px-5 py-8">
                <div className="flex items-center justify-between mb-6">
                    <h1 className="text-2xl font-bold text-white">AI 분석 리포트 가이드</h1>
                    <button
                        onClick={() => navigate(-1)}
                        className="px-4 py-2 bg-white text-black rounded-md hover:bg-gray-200 transition-colors"
                    >
                        돌아가기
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
                                className={`repo-btn w-12 h-12 rounded-md flex items-center justify-center text-lg font-bold cursor-pointer transition-colors ${r === 'A' ? 'bg-[#DBF06D] text-black' : 'bg-white text-black'
                                    }`}
                                onClick={() => { }}
                            >
                                {r}
                            </div>
                        ))}
                    </div>
                    <div className="guide-repo-name bg-[#DBF06D] text-black px-6 py-3 rounded-md text-base font-bold w-[400px]">
                        WorkingTitle-daylog
                    </div>
                    <div
                        className="w-12 h-12 bg-white rounded-md flex items-center justify-center text-base font-bold cursor-pointer"
                        onClick={startTour}
                    >
                        ?
                    </div>
                </div>

                <div className="flex gap-5">
                    <div className="w-[280px] flex flex-col gap-4">
                        <div className="guide-profile bg-[#FFF6B1] rounded-md p-4">
                            <div className="text-[15px] font-bold mb-2.5 text-black">🌱 SSAFY14님의 프로필 요약</div>
                            <div className="text-[13px] leading-relaxed text-black">
                                Django와 Django REST Framework를 활용하여 웹 서비스 백엔드를 구축한 경험을 보유하고 있습니다. AI 기반 기능 구현을 위한 APScheduler 활용 등, 데이터 처리 및 비동기 작업에 대한 이해를 바탕으로 복잡한 기능 구현을 시도한 점이 돋보입니다.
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
                                    AI 기반 소셜 다이어리 플랫폼으로, 사용자가 일상 기록을 관리하고 소셜 상호작용을 할 수 있도록 지원하는 서비스입니다.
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
