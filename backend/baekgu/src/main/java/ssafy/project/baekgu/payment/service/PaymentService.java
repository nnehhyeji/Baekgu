package ssafy.project.baekgu.payment.service;

import ssafy.project.baekgu.payment.dto.request.PaymentConfirmRequestDto;
import ssafy.project.baekgu.payment.dto.request.PaymentReadyRequestDto;
import ssafy.project.baekgu.payment.dto.request.PromotionCodeRequestDto;
import ssafy.project.baekgu.payment.dto.response.AddCreditResponseDto;
import ssafy.project.baekgu.payment.dto.response.PaymentReadyResponseDto;

public interface PaymentService {

    AddCreditResponseDto confirmPayment(Long userId, PaymentConfirmRequestDto paymentConfirmRequestDto);

    PaymentReadyResponseDto readyPayment(Long userId, PaymentReadyRequestDto dto);

    AddCreditResponseDto applyPromotionCode(Long userId, PromotionCodeRequestDto promotionCodeRequestDto);

}
