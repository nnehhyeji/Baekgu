package ssafy.project.baekgu.payment.service;

import ssafy.project.baekgu.payment.dto.request.PaymentConfirmRequestDto;
import ssafy.project.baekgu.payment.dto.request.PaymentReadyRequestDto;
import ssafy.project.baekgu.payment.dto.response.PaymentReadyResponseDto;

public interface PaymentService {

    void confirmPayment(Long userId, PaymentConfirmRequestDto paymentConfirmRequestDto);

    PaymentReadyResponseDto readyPayment(Long userId, PaymentReadyRequestDto dto);

}
