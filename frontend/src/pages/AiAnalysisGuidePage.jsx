import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { driver } from "driver.js";
import "driver.js/dist/driver.css";

const steps = [
    {
        element: '.guide-total-section',
        popover: {
            title: '📢 전체 요약 리포트',
            description: '이 영역은 모든 프로젝트를 종합한 정보입니다.<br />리포트 이름, 사용자 역량 요약, 추천 공고를 한눈에 확인하세요.',
            side: "right",
            align: 'start'
        }
    },
    {
        element: '.guide-single-section',
        popover: {
            title: '🔍 프로젝트 단일 분석 리포트',
            description: '선택한 특정 프로젝트에 대한 AI의 상세 분석 내용입니다.<br />번호를 눌러 프로젝트별 상세 리포트를 전환하며 볼 수 있습니다.',
            side: "left",
            align: 'start'
        }
    },
    { element: '.guide-date', popover: { title: '리포트 제목', description: '리포트가 생성된 날짜로 제목이 생성됩니다.<br />리포트 이름은 목록에서 수정 가능합니다.', side: "bottom", align: 'start' } },
    { element: '.guide-profile', popover: { title: '전체 리포트 요약', description: '전체 레포지토리를 종합한 프로필 요약입니다.', side: "right", align: 'start' } },
    { element: '.guide-jobs', popover: { title: '공고 추천', description: '전체 리포트 분석을 바탕으로 역량에 맞는 채용 공고 추천입니다. 더보기를 클릭하면 더 많은 공고를 확인할 수 있습니다.', side: "right", align: 'start' } },
    { element: '.guide-repo-name', popover: { title: '레포지토리 이름', description: '현재 선택한 레포지토리의 이름입니다.', side: "bottom", align: 'center' } },
    { element: '.guide-repo-select', popover: { title: '레포지토리 전환', description: '분석된 레포지토리를 전환하여 볼 수 있습니다.', side: "bottom", align: 'end' } },
    { element: '.guide-summary', popover: { title: '선택한 레포지토리 요약', description: '선택된 레포지토리의 요약입니다.', side: "bottom", align: 'start' } },
    { element: '.guide-techstack', popover: { title: '기술 스택', description: '선택된 레포지토리의 기술 스택입니다.', side: "bottom", align: 'start' } },
    { element: '.guide-features', popover: { title: '핵심 기능', description: 'AI가 분석한 핵심 기능과 구현 방법입니다.', side: "top", align: 'start' } },
    { element: '.guide-collaboration', popover: { title: '협업 스타일', description: '커밋 패턴을 분석한 협업 스타일입니다.', side: "top", align: 'start' } },
    { element: '.guide-improvement', popover: { title: '개선 방향', description: '더 나은 개발자가 되기 위한 AI의 제언입니다.', side: "top", align: 'start' } }
];

const AiAnalysisGuidePage = () => {
    const navigate = useNavigate();

    useEffect(() => {
        const driverObj = driver({
            showProgress: true,
            animate: true,
            allowClose: true,
            stagePadding: 5,
            nextBtnText: '다음',
            prevBtnText: '이전',
            doneBtnText: '완료',
            steps: steps,
            onDestroyed: () => navigate(-1)
        });
        driverObj.drive();
        const handleKeyDown = (e) => {
            if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); driverObj.moveNext(); }
            if (e.key === 'Escape') { driverObj.destroy(); navigate(-1); }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            driverObj.destroy();
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [navigate]);

    return (
        <div className="h-screen bg-black text-white flex flex-col overflow-hidden">
            <style>
                {`.driver-popover { border-radius: 12px; padding: 15px; }`}
            </style>

            <div className="max-w-[1000px] w-full mx-auto px-5 pt-8 flex-1 flex flex-col overflow-hidden">
                <div className="flex items-center gap-3 mb-6">
                    <button onClick={() => navigate(-1)} className="flex items-center justify-center p-1 -ml-2 hover:bg-white/10 rounded-full transition-colors group">
                        <ChevronLeft size={32} className="text-white transform translate-y-[0.5px]" />
                    </button>
                    <h1 className="text-2xl font-bold leading-none mt-[3px]">AI 분석 리포트 가이드</h1>
                </div>

                <div className="flex gap-5 flex-1 overflow-hidden mb-8">
                    {/* [LEFT] 전체 요약 섹션 */}
                    <div className="guide-total-section w-[280px] shrink-0 flex flex-col gap-4 h-full">
                        <div className="guide-date bg-white text-black px-5 py-3 rounded-md text-base font-bold flex items-center justify-center shrink-0">
                            2026.02.04 16:41:55
                        </div>

                        <div className="guide-profile bg-[#FFF6B1] rounded-md p-4 text-black flex-1 min-h-0 flex flex-col">
                            <div className="text-[15px] font-bold mb-2.5 shrink-0">🌱 SSAFY14님의 전체 리포트 요약</div>
                            <div className="flex-1 overflow-y-auto pr-1 text-[13px] leading-relaxed">
                                Django와 Django REST Framework를 활용하여 웹 서비스 백엔드를 구축한 경험을 보유하고 있습니다. AI 기반 기능 구현을 위한 APScheduler 활용 등, 데이터 처리 및 비동기 작업에 대한 이해를 바탕으로 복잡한 기능 구현을 시도한 점이 돋보입니다.
                            </div>
                        </div>

                        <div className="guide-jobs bg-white rounded-md p-4 text-black shrink-0">
                            <div className="flex items-center justify-between mb-2.5">
                                <div className="text-[15px] font-bold">🚀 지금 FIT한 공고 추천</div>
                                <div className="text-[10px] text-gray-600">더보기 →</div>
                            </div>
                            <div className="py-3 border-b border-gray-200">
                                <div className="text-sm font-bold truncate">한국정보보호산업협회</div>
                                <div className="text-xs text-gray-600 mt-1 truncate">SI/SM 사업부</div>
                            </div>
                            <div className="py-3 border-b border-gray-200">
                                <div className="text-sm font-bold truncate">KIS정보통신</div>
                                <div className="text-xs text-gray-600 mt-1 truncate">VAN백오피스 개발 채용</div>
                            </div>
                            <div className="py-3">
                                <div className="text-sm font-bold truncate">KT</div>
                                <div className="text-xs text-gray-600 mt-1 truncate">2026년도 가을학기 AI석사과정 신입생 모집</div>
                            </div>
                        </div>
                    </div>

                    {/* [RIGHT] 단일 분석 섹션 */}
                    <div className="guide-single-section flex-1 flex flex-col gap-4 overflow-hidden">
                        <div className="flex gap-4 items-center shrink-0">
                            <div className="guide-repo-name bg-[#DBF06D] text-black px-6 py-3 rounded-md text-base font-bold w-[475px] flex items-center justify-center shrink-0">
                                <span className="truncate">READMEEE</span>
                            </div>
                            <div className="guide-repo-select flex gap-2.5 ml-auto">
                                {[1, 2, 3].map(num => (
                                    <div key={num} className={`w-12 h-12 rounded-md flex items-center justify-center text-lg font-bold ${num === 1 ? 'bg-[#DBF06D] text-black' : 'bg-white text-black opacity-50'}`}>
                                        {num}
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex-1 flex flex-col gap-4 overflow-y-auto pr-2">
                            <div className="flex gap-4 shrink-0">
                                <div className="guide-summary flex-1 bg-white rounded-md p-4 text-black">
                                    <div className="text-[15px] font-bold mb-2.5">📫 READMEEE 한줄 요약</div>
                                    <div className="text-[13px] leading-relaxed">AI 기반 소셜 다이어리 플랫폼으로, 사용자가 일상 기록을 관리하고 소셜 상호작용을 할 수 있도록 지원하는 서비스입니다.</div>
                                </div>
                                <div className="guide-techstack flex-1 bg-white rounded-md p-4 text-black">
                                    <div className="text-[15px] font-bold mb-2.5">🛠️ Tech Stack</div>
                                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                                        <img src="https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=Python&logoColor=white" className="h-[20px]" alt="py" />
                                        <img src="https://img.shields.io/badge/django-092E20?style=flat-square&logo=django&logoColor=white" className="h-[20px]" alt="dj" />
                                        <img src="https://img.shields.io/badge/django rest framework-092E20?style=flat-square&logo=django&logoColor=white" className="h-[20px]" alt="drf" />
                                        <img src="https://img.shields.io/badge/vue.js-41B883?style=flat-square&logo=vue.js&logoColor=white" className="h-[20px]" alt="vue" />
                                        <img src="https://img.shields.io/badge/vite.js-41B883?style=flat-square&logo=vite.js&logoColor=white" className="h-[20px]" alt="vite" />
                                        <img src="https://img.shields.io/badge/APScheduler-41B883?style=flat-square&logo=APScheduler&logoColor=white" className="h-[20px]" alt="apscheduler" />
                                    </div>
                                </div>
                            </div>

                            <div className="guide-features bg-white rounded-md p-5 text-black">
                                <div className="text-[15px] font-bold mb-3">💡 핵심 기능 설명</div>
                                <div className="text-[13px] leading-relaxed space-y-4">
                                    <div>
                                        <div className="font-bold text-[14px] mb-2"><strong>주요 기능 1</strong></div>
                                        <div className="space-y-1.5 text-gray-700">
                                            <div className="flex gap-1.5"><span className="shrink-0 font-bold">• 기능명:</span><span>AI 기반 일일 질문 생성</span></div>
                                            <div className="flex gap-1.5"><span className="shrink-0 font-bold">• 기능 설명:</span><span>사용자의 일상 기록을 돕기 위해 AI가 개인화된 질문을 생성합니다.</span></div>
                                            <div className="flex gap-1.5"><span className="shrink-0 font-bold">• 구현 방법:</span><span>OpenAI API와 APScheduler를 연동하여 매일 정해진 시간에 데이터를 처리합니다.</span></div>
                                            <div className="flex gap-1.5"><span className="shrink-0 font-bold">• 직무 가치:</span><span>외부 API 통합 능력과 백엔드 비동기 로직 설계 역량을 보여줍니다.</span></div>
                                        </div>
                                    </div>
                                    <div>
                                        <div className="font-bold text-[14px] mb-2"><strong>주요 기능 2</strong></div>
                                        <div className="space-y-1.5 text-gray-700">
                                            <div className="flex gap-1.5"><span className="shrink-0 font-bold">• 기능명:</span><span>게시글 작성 및 관리</span></div>
                                            <div className="flex gap-1.5"><span className="shrink-0 font-bold">• 기능 설명:</span><span>사용자가 질문에 대한 답변을 게시글 형태로 작성하고, 이를 조회 및 삭제할 수 있는 기능입니다.</span></div>
                                            <div className="flex gap-1.5"><span className="shrink-0 font-bold">• 구현 방법:</span><span>Django REST Framework를 통해 API를 제공하여 게시글 CRUD 기능을 구현합니다.</span></div>
                                            <div className="flex gap-1.5"><span className="shrink-0 font-bold">• 직무 가치:</span><span>RESTful API 설계 및 CRUD 기능 구현 능력을 나타냅니다.</span></div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="guide-collaboration bg-white rounded-md p-4 text-black">
                                <div className="text-[15px] font-bold mb-2.5">👨🏻‍💻 협업 스타일 : 다인 협업</div>
                                <div className="text-[13px] leading-relaxed space-y-1.5 text-gray-700">
                                    <div className="flex gap-1.5"><span className="shrink-0 font-bold">• 가독성:</span><span className="flex-1">커밋 메시지가 명확하고 구체적이며, 작업 내용이 잘 설명되어 있어 가독성이 높음.</span></div>
                                    <div className="flex gap-1.5"><span className="shrink-0 font-bold">• 컨벤션 준수 여부:</span><span className="flex-1">일부 커밋 메시지는 fix:와 같은 형식을 사용하여 commit convention을 준수하고 있으나, 전체적으로 일관된 규칙은 부족함.</span></div>
                                </div>
                            </div>

                            <div className="guide-improvement bg-white rounded-md p-4 text-black">
                                <div className="text-[15px] font-bold mb-2.5">📊 개선 방향</div>
                                <div className="text-[13px] leading-relaxed text-gray-700 space-y-1">
                                    <div>• 게시글 작성 제한을 더 유연하게 설정할 수 있는 옵션 추가를 고려할 수 있습니다.</div>
                                    <div>• 사용자 경험을 개선하기 위해 UI/UX 디자인에 대한 피드백을 반영할 수 있습니다.</div>
                                    <div>• API 호출 시 에러 처리를 개선하여 다양한 예외 상황에 대한 대응력을 높일 수 있습니다.</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AiAnalysisGuidePage;