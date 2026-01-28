import React, { useEffect } from 'react';
import Button from '../../common/Button';

const JobDetailModal = ({ job, onClose }) => {
    if (!job) return null;

    // ESC 키로 모달 닫기
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        document.body.style.overflow = 'hidden'; // 스크롤 방지
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'unset';
        };
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6">
            {/* 배경 (클릭 시 닫기) */}
            <div
                className="absolute inset-0 bg-black/60 backdrop-blur-[2px] transition-opacity"
                onClick={onClose}
            ></div>

            {/* 모달 콘텐츠 영역 */}
            <div className="relative bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col md:flex-row overflow-hidden">
                {/* 닫기 버튼 (모바일/데스크탑) */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 z-10 p-2 rounded-full bg-white/80 hover:bg-gray-100 transition-colors text-gray-500"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>

                {/* 좌측: 이미지 및 핵심 정보 */}
                <div className="w-full md:w-2/5 h-64 md:h-auto relative bg-gray-50 flex-shrink-0">
                    <img
                        src={job.image}
                        alt={job.company}
                        className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent flex flex-col justify-end p-6 text-white md:hidden">
                        <h2 className="text-2xl font-bold">{job.company}</h2>
                        <p className="opacity-90">{job.title}</p>
                    </div>
                </div>

                {/* 우측: 상세 내용 */}
                <div className="flex-1 p-6 md:p-10 flex flex-col">
                    {/* 헤더 (데스크탑) */}
                    <div className="hidden md:block mb-6">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="bg-point/10 text-point px-3 py-1 rounded-full text-sm font-bold">
                                {job.company}
                            </span>
                            <span className="text-gray-400 text-sm">
                                {job.tags?.join(' · ') || '경력 무관'}
                            </span>
                        </div>
                        <h2 className="text-3xl font-bold text-gray-900 leading-tight">
                            {job.title}
                        </h2>
                    </div>

                    {/* 스크롤 가능한 본문 영역 */}
                    <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-8">
                        {/* 직무 설명 (예시 데이터) */}
                        <section>
                            <h3 className="text-lg font-bold text-gray-900 mb-3 border-l-4 border-point pl-3">
                                주요 업무
                            </h3>
                            <p className="text-gray-600 leading-relaxed">
                                백엔드 시스템 설계 및 개발을 담당합니다. 대규모 트래픽을 안정적으로 처리할 수 있는 아키텍처를 고민하고,
                                마이크로서비스 환경에서의 효율적인 데이터 통신을 구현합니다. 팀원들과의 적극적인 소통을 통해
                                더 나은 서비스를 만들어가는 여정에 함께하실 분을 찾습니다.
                            </p>
                        </section>

                        <section>
                            <h3 className="text-lg font-bold text-gray-900 mb-3 border-l-4 border-point pl-3">
                                자격 요건
                            </h3>
                            <ul className="list-disc list-inside text-gray-600 space-y-2">
                                <li>Java, Spring Boot 기반 개발 경험 3년 이상</li>
                                <li>RDBMS 및 NoSQL 데이터베이스 활용 능력</li>
                                <li>AWS 클라우드 환경에서의 서비스 운영 경험</li>
                                <li>원활한 커뮤니케이션 및 협업 능력</li>
                            </ul>
                        </section>

                        <section>
                            <h3 className="text-lg font-bold text-gray-900 mb-3 border-l-4 border-point pl-3">
                                우대 사항
                            </h3>
                            <ul className="list-disc list-inside text-gray-600 space-y-2">
                                <li>MSA(Microservices Architecture) 설계 및 운영 경험</li>
                                <li>대용량 트래픽 처리 경험</li>
                                <li>오픈소스 기여 경험</li>
                            </ul>
                        </section>
                    </div>

                    {/* 하단 액션 버튼 */}
                    <div className="mt-8 pt-6 border-t border-gray-100 flex gap-4">
                        <Button variant="outline-gray" className="flex-1">
                            관심 등록
                        </Button>
                        <Button variant="primary" className="flex-[2]">
                            지원하기
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default JobDetailModal;
