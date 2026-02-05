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
import ssafy.project.baekgu.payment.dto.request.PaymentReadyRequestDto;
import ssafy.project.baekgu.payment.dto.request.PromotionCodeRequestDto;
import ssafy.project.baekgu.payment.dto.response.AddCreditResponseDto;
import ssafy.project.baekgu.payment.dto.response.PaymentReadyResponseDto;
import ssafy.project.baekgu.payment.entity.*;
import ssafy.project.baekgu.payment.repository.PaymentRepository;
import ssafy.project.baekgu.payment.repository.PromotionHistoryRepository;
import ssafy.project.baekgu.payment.repository.UserCreditRepository;
import ssafy.project.baekgu.payment.service.PaymentService;
import ssafy.project.baekgu.user.entity.SocialAccount;
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.repository.SocialAccountRepository;
import ssafy.project.baekgu.user.repository.UserRepository;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Arrays;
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

    private final UserRepository userRepository;
    private final PaymentRepository paymentRepository;
    private final UserCreditRepository userCreditRepository;
    private final SocialAccountRepository socialAccountRepository;
    private final PromotionHistoryRepository promotionHistoryRepository;

    @Override
    public AddCreditResponseDto confirmPayment(Long userId, PaymentConfirmRequestDto dto) {

        userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("사용자를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

        socialAccountRepository.findByUserId(userId)
                .orElseThrow(() -> new CustomException("깃허브 연동 사용자만 이용 가능합니다.", ErrorCode.USER_NOT_FOUND));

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

            credit.addCredit(dto.getAmount());

            log.info("✅ 결제 성공 및 크레딧 충전 완료 - User: {}, Amount: {}", userId, dto.getAmount());

            return AddCreditResponseDto.builder()
                    .creditAmount(dto.getAmount())
                    .build();

        } catch (Exception e) {
            log.error("❌ 결제 처리 중 오류 발생: {}", e.getMessage());
            throw new CustomException("결제 최종 승인 중 오류가 발생했습니다.", ErrorCode.BAD_REQUEST);
        }

    }

    @Override
    public PaymentReadyResponseDto readyPayment(Long userId, PaymentReadyRequestDto dto) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("사용자를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

        socialAccountRepository.findByUserId(userId)
                .orElseThrow(() -> new CustomException("깃허브 연동 사용자만 이용 가능합니다.", ErrorCode.USER_NOT_FOUND));

        Long orderId = Long.parseLong(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmssSSS")));

        Payment payment = Payment.builder()
                .user(user)
                .order(orderId)
                .amount(dto.getAmount())
                .payStatus(PayStatus.READY)
                .method(dto.getPaymentMethod())
                .build();

        paymentRepository.save(payment);
        return PaymentReadyResponseDto.builder()
                .orderId(orderId.toString())
                .amount(dto.getAmount())
                .orderName("백구 크레딧 충전")
                .build();

    }

    @Override
    public AddCreditResponseDto applyPromotionCode(Long userId, PromotionCodeRequestDto promotionCodeRequestDto) {

        userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("사용자를 찾을 수 없습니다.", ErrorCode.USER_NOT_FOUND));

        socialAccountRepository.findByUserId(userId)
                .orElseThrow(() -> new CustomException("깃허브 연동 사용자만 이용 가능합니다.", ErrorCode.USER_NOT_FOUND));

        PromotionCode promotionCode = Arrays.stream(PromotionCode.values())
                .filter(pc -> pc.getPromotionCodeName().equals(promotionCodeRequestDto.getPromotionCode()))
                .findFirst()
                .orElseThrow(() -> new CustomException("유효하지 않은 프로모션 코드입니다.", ErrorCode.INVALID_PROMOTION_CODE));

        if (promotionHistoryRepository.existsByUserIdAndPromotionCode(userId, promotionCode)) {
            throw new CustomException("이미 사용된 프로모션 코드입니다.", ErrorCode.ALREADY_USED_PROMOTION);
        }

        UserCredit userCredit = userCreditRepository.findByUserId(userId)
                .orElseThrow(() -> new CustomException("크레딧 정보를 찾을 수 없습니다.", ErrorCode.BAD_REQUEST));

        userCredit.addCredit(promotionCode.getPromotionAddCount());

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException("사용자를 찾을 수 없습니다.", ErrorCode.NOT_FOUND));

        promotionHistoryRepository.save(PromotionHistory.builder()
                .user(user)
                .promotionCode(promotionCode)
                .build());

        return AddCreditResponseDto.builder()
                .creditAmount(promotionCode.getPromotionAddCount())
                .build();

    }
}
