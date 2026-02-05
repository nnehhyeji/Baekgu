import React from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { XCircle, ArrowLeft, HelpCircle } from 'lucide-react';

const PaymentFail = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const errorCode = searchParams.get('code');
    const errorMessage = searchParams.get('message');

    return (
        <div className="min-h-[80vh] flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-md p-8 rounded-3xl shadow-xl border border-gray-100 text-center">
                <div className="flex flex-col items-center gap-6">
                    <div className="p-4 bg-red-50 rounded-full">
                        <XCircle size={64} className="text-red-500" />
                    </div>

                    <div className="space-y-2">
                        <h2 className="text-3xl font-black text-gray-800">결제 실패</h2>
                        <p className="text-gray-500">결제 진행 중 오류가 발생했습니다.</p>
                    </div>

                    <div className="bg-red-50/50 w-full p-6 rounded-2xl flex flex-col gap-3">
                        <div className="flex justify-between items-start text-left">
                            <span className="text-red-400 text-sm font-medium whitespace-nowrap">에러 코드</span>
                            <span className="text-red-700 font-mono text-sm ml-4">{errorCode || 'UNKNOWN_ERROR'}</span>
                        </div>
                        <div className="flex justify-between items-start text-left">
                            <span className="text-red-400 text-sm font-medium whitespace-nowrap">에러 메시지</span>
                            <span className="text-red-700 font-medium text-sm ml-4">{errorMessage || '알 수 없는 오류가 발생했습니다.'}</span>
                        </div>
                    </div>

                    <div className="flex flex-col w-full gap-3">
                        <button
                            onClick={() => navigate('/mypage')}
                            className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-xl active:scale-95"
                        >
                            <ArrowLeft size={20} />
                            마이페이지로 돌아가기
                        </button>

                        <a
                            href="https://docs.tosspayments.com/reference/error-codes"
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-center gap-2 text-sm text-gray-400 hover:text-gray-600 transition-colors"
                        >
                            <HelpCircle size={14} />
                            도움말 확인하기
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PaymentFail;
