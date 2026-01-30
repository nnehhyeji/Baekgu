import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Button from '../components/common/Button';

const AiRepoAnalysisResult = () => {
    const { id, repoId } = useParams();
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-white pb-24 flex justify-center">
            <div className="w-full max-w-[1440px] px-6 md:px-12 lg:px-[126px] relative">
                {/* 헤더 */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end mt-12 md:mt-[149px] mb-8 gap-2">
                    <h1 className="font-serif font-bold text-2xl md:text-[25px] leading-tight text-black tracking-wide">
                        레포지토리 상세 분석
                    </h1>
                </div>

                {/* 상세 내용 (Placeholder) */}
                <div className="w-full bg-gray-50 border border-gray-200 p-8 min-h-[400px]">
                    <h2 className="text-xl font-bold mb-4">Repository ID: {repoId}</h2>
                    <p className="text-gray-600 mb-8">
                        이 공간에는 해당 레포지토리에 대한 상세한 AI 코드 분석 결과, 개선 제안,
                        코드 품질 지표 등이 표시될 예정입니다.
                    </p>
                    <div className="w-full h-[200px] bg-gray-200 flex items-center justify-center text-gray-400">
                        Chart / Code Snippet Area
                    </div>
                </div>

                <div className="flex justify-center mt-12">
                    <Button
                        variant="secondary"
                        onClick={() => navigate(`/ai-reports/${id}`)}
                        className="!px-12 !py-3"
                    >
                        전체 리포트로 돌아가기
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default AiRepoAnalysisResult;
