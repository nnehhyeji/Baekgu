import React, { useState, forwardRef, useImperativeHandle } from 'react';
import { loadTossPayments } from '@tosspayments/payment-sdk';
import { readyPayment, applyPromotionCode } from '../../../api/paymentApi';
import { toast } from 'react-toastify';
import { CreditCard, PlusCircle, X, Ticket } from 'lucide-react';

const TOSS_CLIENT_KEY = import.meta.env.VITE_TOSS_CLIENT_KEY || 'test_ck_LlDJaYngroy2plb2ogxK3ezGdRpX';

const CreditChargeSection = forwardRef(({ userData, onUpdate }, ref) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedAmount, setSelectedAmount] = useState(10000);
    const [loading, setLoading] = useState(false);
    const [showPromotionInput, setShowPromotionInput] = useState(false);
    const [promotionCode, setPromotionCode] = useState('');
    const [isSubmittingPromotion, setIsSubmittingPromotion] = useState(false);

    const amounts = [5000, 10000, 30000, 50000, 100000];

    useImperativeHandle(ref, () => ({
        openModal: () => setIsModalOpen(true)
    }));

    const handleChargeRequest = async () => {
        try {
            setLoading(true);

            // 1. 백엔드에 결제 준비 요청
            const readyData = await readyPayment({
                amount: selectedAmount,
                paymentMethod: 'VIRTUAL_ACCOUNT'
            });

            if (!readyData || !readyData.data) {
                throw new Error('결제 준비 중 오류가 발생했습니다.');
            }

            const { orderId, amount } = readyData.data;

            // 2. 토스 페이먼츠 실행
            const tossPayments = await loadTossPayments(TOSS_CLIENT_KEY);

            await tossPayments.requestPayment('카드', {
                amount: amount,
                orderId: orderId,
                orderName: `크레딧 ${amount.toLocaleString()}원 충전`,
                successUrl: `${window.location.origin}/payment/success`,
                failUrl: `${window.location.origin}/payment/fail`,
            });

        } catch (error) {
            console.error('결제 요청 중 오류:', error);
            toast.error(error.message || '결제 요청 중 오류가 발생했습니다.');
        } finally {
            setLoading(false);
        }
    };

    const handlePromotionSubmit = async () => {
        if (!promotionCode.trim()) {
            toast.warn('프로모션 코드를 입력해주세요.');
            return;
        }

        try {
            setIsSubmittingPromotion(true);
            const response = await applyPromotionCode(promotionCode);

            toast.success(response.message || '프로모션 코드가 적용되었습니다!');
            setPromotionCode('');
            setShowPromotionInput(false);

            if (onUpdate) {
                await onUpdate();
            }
        } catch (error) {
            console.error('프로모션 코드 적용 오류:', error);
            const errorMsg = error.response?.data?.message || '유효하지 않은 프로모션 코드입니다.';
            toast.error(errorMsg);
        } finally {
            setIsSubmittingPromotion(false);
        }
    };
    const isProcessing = loading || isSubmittingPromotion;

    return (
        <>
            {isModalOpen && (
                <div className="fixed inset-0 z-[10002] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
                    <div className="bg-[#1A1A1A] w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 border border-zinc-800">
                        <div className="flex flex-col p-6 border-b border-zinc-800">
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-3">
                                    <h4 className="text-xl font-bold text-white">충전 금액 선택</h4>
                                    <button
                                        onClick={() => setShowPromotionInput(!showPromotionInput)}
                                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold transition-all ${showPromotionInput
                                            ? 'bg-primary text-white shadow-sm'
                                            : 'bg-zinc-800 text-primary hover:bg-zinc-700'
                                            }`}
                                    >
                                        <Ticket size={14} />
                                        프로모션
                                    </button>
                                </div>
                                <button
                                    onClick={() => {
                                        setIsModalOpen(false);
                                        setShowPromotionInput(false);
                                    }}
                                    className="p-2 hover:bg-zinc-800 rounded-full transition-colors"
                                >
                                    <X size={20} className="text-zinc-500" />
                                </button>
                            </div>
                            <p className="text-sm text-zinc-400">AI 기능을 위한 크레딧을 충전하세요.</p>
                        </div>

                        <div className="p-6">
                            {showPromotionInput && (
                                <div className="mb-6 p-4 bg-zinc-900 rounded-xl border border-zinc-700 animate-in slide-in-from-top-2 duration-200">
                                    <label className="block text-xs font-bold text-primary uppercase tracking-wider mb-2">프로모션 코드 입력</label>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={promotionCode}
                                            onChange={(e) => setPromotionCode(e.target.value)}
                                            placeholder="프로모션 코드를 입력하세요"
                                            className="flex-1 px-3 py-2 bg-[#121212] border border-zinc-700 text-white rounded-lg focus:outline-none focus:ring-1 focus:ring-primary font-mono text-sm"
                                        />
                                        <button
                                            onClick={handlePromotionSubmit}
                                            disabled={isSubmittingPromotion || !promotionCode.trim()}
                                            className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-primary/90 disabled:bg-zinc-800 disabled:text-zinc-600 transition-all"
                                        >
                                            {isSubmittingPromotion ? '...' : '적용'}
                                        </button>
                                    </div>
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-3 mb-8">
                                {amounts.map((amount) => (
                                    <button
                                        key={amount}
                                        onClick={() => setSelectedAmount(amount)}
                                        disabled={isProcessing}
                                        className={`py-4 px-4 rounded-xl border-2 transition-all font-bold text-center ${selectedAmount === amount
                                            ? 'border-primary bg-primary/10 text-primary'
                                            : 'border-zinc-800 bg-[#121212] text-zinc-400 hover:border-zinc-700 hover:text-zinc-300'
                                            }`}
                                    >
                                        {amount.toLocaleString()}원
                                    </button>
                                ))}
                            </div>

                            <div className="bg-zinc-900 p-4 rounded-xl mb-8 flex justify-between items-center border border-zinc-800">
                                <span className="text-zinc-400 font-medium">충전 후 크레딧</span>
                                <span className="text-xl font-bold text-primary">
                                    {((userData?.userCredit || 0) + selectedAmount).toLocaleString()} Ͼ
                                </span>
                            </div>

                            <button
                                onClick={handleChargeRequest}
                                disabled={isProcessing}
                                className={`w-full py-4 rounded-xl font-bold text-lg transition-all shadow-lg ${isProcessing
                                    ? 'bg-zinc-800 cursor-not-allowed text-zinc-600'
                                    : 'bg-primary hover:bg-primary/90 text-white active:scale-[0.98]'
                                    }`}
                            >
                                {loading ? (
                                    <div className="flex items-center justify-center gap-2">
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        <span>처리 중...</span>
                                    </div>
                                ) : isSubmittingPromotion ? (
                                    <div className="flex items-center justify-center gap-2">
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        <span>정보 갱신 중...</span>
                                    </div>
                                ) : (
                                    `${selectedAmount.toLocaleString()}원 결제하기`
                                )}
                            </button>

                            <p className="mt-4 text-center text-xs text-zinc-500">
                                결제 시 이용약관에 동의하는 것으로 간주됩니다.
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
});

export default CreditChargeSection;