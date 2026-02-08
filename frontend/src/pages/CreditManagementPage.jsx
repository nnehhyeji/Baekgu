import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadTossPayments } from '@tosspayments/payment-sdk';
import { readyPayment, applyPromotionCode } from '../api/paymentApi';
import { toast } from 'react-toastify';
import useAuthStore from '../store/useAuthStore';
import { CreditCard, Wallet, ArrowLeft, Ticket, CheckCircle2 } from 'lucide-react';

const TOSS_CLIENT_KEY = import.meta.env.VITE_TOSS_CLIENT_KEY || 'test_ck_LlDJaYngroy2plb2ogxK3ezGdRpX';

const CreditManagementPage = () => {
    const navigate = useNavigate();
    const { user, syncUser } = useAuthStore();
    const [userData, setUserData] = useState(user);
    const [loadingData, setLoadingData] = useState(!user);

    // Charging related states
    const [selectedAmount, setSelectedAmount] = useState(10000);
    const [isCharging, setIsCharging] = useState(false);
    const [promotionCode, setPromotionCode] = useState('');
    const [isSubmittingPromotion, setIsSubmittingPromotion] = useState(false);
    const [showPromotionInput, setShowPromotionInput] = useState(false);

    const amounts = [5000, 10000, 30000, 50000, 100000];

    const fetchUserData = async () => {
        try {
            setLoadingData(true);
            const data = await syncUser();
            setUserData(data);
        } catch (error) {
            console.error("사용자 정보 로딩 실패:", error);
        } finally {
            setLoadingData(false);
        }
    };

    useEffect(() => {
        fetchUserData();
    }, []);

    const handleChargeRequest = async () => {
        try {
            setIsCharging(true);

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
            setIsCharging(false);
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

            // 유저 정보 갱신
            await syncUser(true);
            setUserData(user); // store's user will be updated by syncUser
        } catch (error) {
            console.error('프로모션 코드 적용 오류:', error);
            const errorMsg = error.response?.data?.message || '유효하지 않은 프로모션 코드입니다.';
            toast.error(errorMsg);
        } finally {
            setIsSubmittingPromotion(false);
        }
    };

    if (loadingData) {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
            </div>
        );
    }

    const isProcessing = isCharging || isSubmittingPromotion;

    return (
        <div className="min-h-screen bg-black font-sans relative overflow-hidden text-white">
            {/* Noise Overlay */}
            <div className="fixed inset-0 w-full h-full pointer-events-none z-[1] opacity-[0.03]">
                <svg className="w-full h-full" style={{ filter: 'contrast(100%) brightness(100%)' }}>
                    <filter id="noiseFilter">
                        <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch" />
                    </filter>
                    <rect width="100%" height="100%" filter="url(#noiseFilter)" />
                </svg>
            </div>

            {/* Main container with MyPage margins */}
            <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-20 pb-12 relative z-10">
                <div className="mb-12">
                    <div className="flex items-center gap-4 mb-3">
                        <button
                            onClick={() => navigate('/mypage')}
                            className="p-2 -ml-2 text-zinc-500 hover:text-white transition-colors group"
                            aria-label="마이페이지로 돌아가기"
                        >
                            <ArrowLeft size={28} className="group-hover:-translate-x-1 transition-transform" />
                        </button>
                        <h1 className="text-4xl font-black tracking-tight">크레딧 관리</h1>
                    </div>
                    <p className="text-zinc-400 ml-12">보유한 크레딧을 확인하고 편리하게 충전하세요.</p>
                </div>

                {/* 2-Column Layout */}
                <div className="flex flex-col lg:flex-row gap-8 items-start">

                    {/* Left Column: Current Credit Status */}
                    <div className="w-full lg:w-1/3">
                        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8 sticky top-24 shadow-2xl">
                            <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center border border-primary/20 mb-6">
                                <Wallet className="text-primary" size={28} />
                            </div>
                            <p className="text-zinc-500 text-sm font-bold mb-1 uppercase tracking-wider">현재 보유 크레딧</p>
                            <h2 className="text-5xl font-black text-white flex items-center gap-2 mb-8">
                                {(userData?.userCredit || 0).toLocaleString()}
                                <span className="text-primary text-2xl font-bold">credits</span>
                            </h2>

                            <div className="space-y-4 pt-6 border-t border-zinc-800">
                                <div className="flex items-center gap-2 text-sm text-zinc-400">
                                    <CheckCircle2 size={16} className="text-primary" />
                                    <span>리포트 분석 서비스 이용 가능 </span>
                                </div>
                                <div className="pl-6 text-sm text-zinc-400">
                                    <p>· 분석 1회 요청 시, 3000 credits</p>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-zinc-400">
                                    <CheckCircle2 size={16} className="text-primary" />
                                    <span>AI 자기소개서 서비스 이용 가능</span>
                                </div>
                                <div className="pl-6 text-sm text-zinc-400 space-y-1">
                                    <p>· 초안 생성 시, 2000 credits</p>
                                    <p>· 내용 수정 시, 1000 credits</p>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-zinc-400">
                                    <CheckCircle2 size={16} className="text-primary" />
                                    <span>충전 완료 시 즉시 반영</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Charging Section (Inline Modal Content) */}
                    <div className="w-full lg:w-2/3 flex flex-col gap-6">
                        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-xl">
                            <div className="flex items-center justify-between mb-8">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-zinc-800 rounded-xl flex items-center justify-center">
                                        <CreditCard size={20} className="text-primary" />
                                    </div>
                                    <h3 className="text-xl font-bold">크레딧 충전</h3>
                                </div>

                                <button
                                    onClick={() => setShowPromotionInput(!showPromotionInput)}
                                    className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold transition-all ${showPromotionInput
                                        ? 'bg-primary text-black'
                                        : 'bg-zinc-800 text-primary hover:bg-zinc-700'
                                        }`}
                                >
                                    <Ticket size={16} />
                                    프로모션
                                </button>
                            </div>

                            {/* Promotion Input */}
                            {showPromotionInput && (
                                <div className="mb-8 p-6 bg-black border border-zinc-800 rounded-2xl animate-in fade-in slide-in-from-top-4 duration-300">
                                    <label className="block text-xs font-black text-primary uppercase tracking-widest mb-3">프로모션 코드</label>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={promotionCode}
                                            onChange={(e) => setPromotionCode(e.target.value)}
                                            placeholder="코드를 입력하세요"
                                            className="flex-1 px-4 py-3 bg-zinc-900 border border-zinc-700 text-white rounded-xl focus:outline-none focus:ring-1 focus:ring-primary font-mono text-sm"
                                        />
                                        <button
                                            onClick={handlePromotionSubmit}
                                            disabled={isSubmittingPromotion || !promotionCode.trim()}
                                            className="px-6 py-3 bg-primary text-black rounded-xl text-sm font-black hover:bg-primary/90 disabled:bg-zinc-800 disabled:text-zinc-600 transition-all shadow-lg shadow-primary/10"
                                        >
                                            {isSubmittingPromotion ? '...' : '적용'}
                                        </button>
                                    </div>
                                </div>
                            )}

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-10">
                                {amounts.map((amount) => (
                                    <button
                                        key={amount}
                                        onClick={() => setSelectedAmount(amount)}
                                        disabled={isProcessing}
                                        className={`py-6 px-4 rounded-2xl border-2 transition-all font-bold text-center flex flex-col items-center gap-1 ${selectedAmount === amount
                                            ? 'border-primary bg-primary/5 text-primary shadow-[0_0_20px_rgba(219,240,109,0.1)]'
                                            : 'border-zinc-800 bg-black text-zinc-500 hover:border-zinc-700 hover:text-zinc-300'
                                            }`}
                                    >
                                        <span className="text-lg">{amount.toLocaleString()}원</span>
                                    </button>
                                ))}
                            </div>

                            <div className="bg-black p-6 rounded-2xl mb-10 flex justify-between items-center border border-zinc-800 shadow-inner">
                                <span className="text-zinc-500 font-bold">충전 후 예상 크레딧</span>
                                <div className="flex items-center gap-2">
                                    <span className="text-2xl font-black text-primary">
                                        {((userData?.userCredit || 0) + selectedAmount).toLocaleString()}
                                    </span>
                                    <span className="text-primary font-black">credits</span>
                                </div>
                            </div>

                            <button
                                onClick={handleChargeRequest}
                                disabled={isProcessing}
                                className={`w-full py-6 rounded-2xl font-black text-xl transition-all shadow-2xl relative overflow-hidden group/pay ${isProcessing
                                    ? 'bg-zinc-800 cursor-not-allowed text-zinc-600'
                                    : 'bg-primary text-black hover:bg-primary/90 shadow-primary/20'
                                    }`}
                            >
                                {!isProcessing && (
                                    <div className="absolute inset-0 bg-white/10 -translate-x-full group-hover/pay:translate-x-full transition-transform duration-700 ease-in-out" />
                                )}
                                {isCharging ? (
                                    <div className="flex items-center justify-center gap-3">
                                        <div className="w-6 h-6 border-3 border-black/20 border-t-black rounded-full animate-spin"></div>
                                        <span>결제 처리 중...</span>
                                    </div>
                                ) : (
                                    `${selectedAmount.toLocaleString()}원 결제하기`
                                )}
                            </button>

                            <p className="mt-6 text-center text-xs text-zinc-600 font-medium">
                                결제 취소는 관리자에게 문의해주세요.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CreditManagementPage;
