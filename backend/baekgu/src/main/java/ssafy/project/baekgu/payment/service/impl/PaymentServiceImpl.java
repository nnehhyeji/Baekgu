package ssafy.project.baekgu.payment.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ssafy.project.baekgu.payment.repository.PaymentRepository;
import ssafy.project.baekgu.payment.repository.UserCreditRepository;
import ssafy.project.baekgu.payment.service.PaymentService;

import java.util.Base64;

@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {
//    toss:
//    secret-key: test_sk_0RnYX2w5327yOENOZkqlVNeyqApQ
//    confirm-url: https://api.tosspayments.com/v1/payments/confirm

//    @Value("${toss.secret-key}")
//    private final String secretKey;
//
//    @Value("${toss.confirm-url}")
//    private final String confirmUrl;

    private final PaymentRepository paymentRepository;
    private final UserCreditRepository userCreditRepository;
    private final String TOSS_SECRET_KEY = "Basic " + Base64.getEncoder().encodeToString(("test_sk_..." + ":").getBytes());
}
