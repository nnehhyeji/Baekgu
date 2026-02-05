package ssafy.project.baekgu.payment.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.payment.dto.request.PaymentConfirmRequestDto;
import ssafy.project.baekgu.payment.entity.Payment;
import ssafy.project.baekgu.payment.entity.UserCredit;
import ssafy.project.baekgu.payment.repository.PaymentRepository;
import ssafy.project.baekgu.payment.repository.UserCreditRepository;
import ssafy.project.baekgu.payment.service.PaymentService;

import javax.print.attribute.standard.Media;
import java.util.Base64;

@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {


    @Value("${toss.secret-key}")
    private String secretKey;

    @Value("${toss.confirm-url}")
    private String confirmUrl;

    private final PaymentRepository paymentRepository;
    private final UserCreditRepository userCreditRepository;

    @Override
    public void confirmPayment(Long userId, PaymentConfirmRequestDto dto) {
        String authHeader = "Basic " + Base64.getEncoder().encodeToString((secretKey + ":").getBytes()); // 토스 API 인증 헤더 준비 (SecretKey 암호화)

        WebClient webClient = WebClient.builder()
                .baseUrl(confirmUrl)
                .defaultHeader(HttpHeaders.AUTHORIZATION, authHeader)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();

        try {

            webClient.post()
                    .bodyValue(dto)
                    .retrieve()
                    .onStatus(HttpStatusCode::isError, response ->
                            Mono.error(new CustomException("토스 결제 승인에 실패했습니다.", ErrorCode.PAYMENT_ACCEPTED_ERROR)))
                    .bodyToMono(String.class)
                    .block();

            Payment payment = paymentRepository.findByOrder(Long.parseLong(dto.getOrderId()))
                    .orElseThrow(() -> new CustomException("결제 내역을 찾을 수 없습니다.", ErrorCode.NOT_FOUND));
            payment.completePayment(dto.getPaymentKey());

            UserCredit credit = userCreditRepository.findByUserId(userId)
                    .orElseThrow(() -> new CustomException("크레딧 정보를 찾을 수 없습니다.", ErrorCode.NOT_FOUND));

            credit.addCredit(dto.getAmount() / 500);

            log.info("✅ 결제 성공 및 크레딧 충전 완료 - User: {}, Amount: {}", userId, dto.getAmount());

        } catch (Exception e) {
            log.error("❌ 결제 처리 중 오류 발생: {}", e.getMessage());
            throw new CustomException("결제 최종 승인 중 오류가 발생했습니다.", ErrorCode.BAD_REQUEST);
        }

    }
}
