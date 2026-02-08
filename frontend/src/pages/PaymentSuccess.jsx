import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { confirmPayment } from '../api/paymentApi';
import { CheckCircle, ArrowRight, RefreshCcw } from 'lucide-react';
import { toast } from 'react-toastify';
import useAuthStore from '../store/useAuthStore';

const PaymentSuccess = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { syncUser } = useAuthStore();
    const [status, setStatus] = useState('processing'); // processing, success, error
    const [message, setMessage] = useState('결제 승인 중입니다...');

    const paymentKey = searchParams.get('paymentKey');
    const orderId = searchParams.get('orderId');
    const amount = searchParams.get('amount');

    const isConfirmed = React.useRef(false);

    useEffect(() => {
        const confirm = async () => {
            if (!paymentKey || !orderId || !amount) {
                setStatus('error');
                setMessage('결제 정보가 올바르지 않습니다.');
                return;
            }

            // 이미 요청을 보냈다면 중단
            if (isConfirmed.current) return;
            isConfirmed.current = true;

            try {
                await confirmPayment({
                    paymentKey,
                    orderId,
                    amount: parseInt(amount, 10),
                });
                setStatus('success');
                setMessage('크레딧 충전이 완료되었습니다.');
                toast.success('결제가 성공적으로 처리되었습니다.');
                syncUser(true);
            } catch (error) {
                console.error('결제 승인 실패:', error);
                setStatus('error');
                setMessage(error.response?.data?.message || '결제 승인 중 오류가 발생했습니다.');
                toast.error('결제 승인에 실패했습니다.');
            }
        };

        confirm();
    }, [paymentKey, orderId, amount]);

    return (
        <div className="min-h-screen bg-black flex items-center justify-center p-4">
            <div className="bg-[#1A1A1A] w-full max-w-md p-8 rounded-3xl shadow-xl border border-zinc-800 text-center">
                {status === 'processing' && (
                    <div className="flex flex-col items-center gap-6">
                        <div className="w-20 h-20 border-4 border-zinc-800 border-t-primary rounded-full animate-spin"></div>
                        <h2 className="text-2xl font-bold text-white">{message}</h2>
                        <p className="text-zinc-400">잠시만 기다려 주세요. 결제를 확정하고 있습니다.</p>
                    </div>
                )}

                {status === 'success' && (
                    <div className="flex flex-col items-center gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="p-4 bg-zinc-900/50 rounded-full border border-zinc-800">
                            <CheckCircle size={64} className="text-primary" />
                        </div>
                        <h2 className="text-3xl font-black text-white">충전 완료!</h2>
                        <div className="bg-zinc-900 w-full p-6 rounded-2xl flex flex-col gap-2 border border-zinc-800">
                            <div className="flex justify-between">
                                <span className="text-zinc-500 font-medium">충전 금액</span>
                                <span className="text-primary font-bold">{parseInt(amount).toLocaleString()}원</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-zinc-500 font-medium">주문 번호</span>
                                <span className="text-zinc-400 font-medium truncate ml-4 text-xs">{orderId}</span>
                            </div>
                        </div>
                        <button
                            onClick={() => navigate('/mypage')}
                            className="w-full py-4 bg-primary hover:bg-primary/90 text-white font-bold rounded-2xl flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-xl active:scale-95"
                        >
                            마이페이지로 이동
                            <ArrowRight size={20} />
                        </button>
                    </div>
                )}

                {status === 'error' && (
                    <div className="flex flex-col items-center gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="p-4 bg-red-500/10 rounded-full border border-red-500/20">
                            <CheckCircle size={64} className="text-red-500 rotate-45" />
                        </div>
                        <h2 className="text-2xl font-bold text-white">결제 처리 실패</h2>
                        <p className="text-red-400 font-medium">{message}</p>
                        <div className="flex w-full gap-3">
                            <button
                                onClick={() => navigate('/mypage')}
                                className="flex-1 py-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold rounded-2xl transition-all"
                            >
                                취소
                            </button>
                            <button
                                onClick={() => window.location.reload()}
                                className="flex-1 py-4 bg-primary hover:bg-primary/90 text-white font-bold rounded-2xl flex items-center justify-center gap-2 transition-all shadow-lg"
                            >
                                <RefreshCcw size={20} />
                                다시 시도
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default PaymentSuccess;
