import React, { useState } from 'react';
import { loadTossPayments } from '@tosspayments/payment-sdk';
import { readyPayment } from '../../../api/paymentApi';
import { toast } from 'react-toastify';
import { CreditCard, PlusCircle, X } from 'lucide-react';

const TOSS_CLIENT_KEY = import.meta.env.VITE_TOSS_CLIENT_KEY || 'test_ck_LlDJaYngroy2plb2ogxK3ezGdRpX';

const CreditChargeSection = ({ userData }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedAmount, setSelectedAmount] = useState(10000);
    const [loading, setLoading] = useState(false);

    const amounts = [5000, 10000, 30000, 50000, 100000];

    const handleChargeRequest = async () => {
        try {
            setLoading(true);

            // 1. 백엔드에 결제 준비 요청
            const readyData = await readyPayment({
                amount: selectedAmount,
                paymentMethod: 'VIRTUAL_ACCOUNT' // 기본적으로 카드로 설정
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

    return (
        <div className="w-full mt-8 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-100 shadow-sm">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-500 rounded-xl text-white">
                        <CreditCard size={28} />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-gray-800">크레딧 충전</h3>
                        <p className="text-sm text-gray-500">AI 분석 및 프리미엄 기능을 위한 크레딧을 충전하세요.</p>
                    </div>
                </div>

                <div className="flex items-center gap-6">
                    {userData?.credit !== undefined && (
                        <div className="text-right">
                            <p className="text-xs text-gray-400 font-medium">현재 보유 크레딧</p>
                            <p className="text-2xl font-black text-blue-600">{userData.credit.toLocaleString()} C</p>
                        </div>
                    )}

                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-md hover:shadow-lg active:scale-95"
                    >
                        <PlusCircle size={20} />
                        충전하기
                    </button>
                </div>
            </div>

            {/* Amount Selection Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[10002] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="flex items-center justify-between p-6 border-b border-gray-100">
                            <h4 className="text-xl font-bold text-gray-800">충전 금액 선택</h4>
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                            >
                                <X size={20} className="text-gray-400" />
                            </button>
                        </div>

                        <div className="p-6">
                            <div className="grid grid-cols-2 gap-3 mb-8">
                                {amounts.map((amount) => (
                                    <button
                                        key={amount}
                                        onClick={() => setSelectedAmount(amount)}
                                        className={`py-4 px-4 rounded-xl border-2 transition-all font-bold text-center ${selectedAmount === amount
                                            ? 'border-blue-500 bg-blue-50 text-blue-600'
                                            : 'border-gray-100 bg-gray-50 text-gray-500 hover:border-gray-200'
                                            }`}
                                    >
                                        {amount.toLocaleString()}원
                                    </button>
                                ))}
                            </div>

                            <div className="bg-gray-50 p-4 rounded-xl mb-8 flex justify-between items-center">
                                <span className="text-gray-500 font-medium">충전 후 크레딧</span>
                                <span className="text-xl font-bold text-blue-600">
                                    {((userData?.credit || 0) + selectedAmount).toLocaleString()} C
                                </span>
                            </div>

                            <button
                                onClick={handleChargeRequest}
                                disabled={loading}
                                className={`w-full py-4 rounded-xl font-bold text-lg transition-all shadow-lg ${loading
                                    ? 'bg-gray-300 cursor-not-allowed text-white'
                                    : 'bg-blue-600 hover:bg-blue-700 text-white active:scale-[0.98]'
                                    }`}
                            >
                                {loading ? (
                                    <div className="flex items-center justify-center gap-2">
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        <span>처리 중...</span>
                                    </div>
                                ) : (
                                    `${selectedAmount.toLocaleString()}원 결제하기`
                                )}
                            </button>

                            <p className="mt-4 text-center text-xs text-gray-400">
                                결제 시 이용약관에 동의하는 것으로 간주됩니다.
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CreditChargeSection;
