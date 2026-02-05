package ssafy.project.baekgu.payment.service;

import ssafy.project.baekgu.payment.dto.request.PaymentConfirmRequestDto;

public interface PaymentService {

    void confirmPayment(Long userId, PaymentConfirmRequestDto paymentConfirmRequestDto);

}
