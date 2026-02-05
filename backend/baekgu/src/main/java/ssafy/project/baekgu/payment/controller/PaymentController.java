package ssafy.project.baekgu.payment.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import ssafy.project.baekgu.auth.security.CustomUserDetails;
import ssafy.project.baekgu.common.advice.SuccessResponse;
import ssafy.project.baekgu.payment.dto.request.PaymentConfirmRequestDto;
import ssafy.project.baekgu.payment.dto.request.PaymentReadyRequestDto;
import ssafy.project.baekgu.payment.dto.request.PromotionCodeRequestDto;
import ssafy.project.baekgu.payment.dto.response.AddCreditResponseDto;
import ssafy.project.baekgu.payment.dto.response.PaymentReadyResponseDto;
import ssafy.project.baekgu.payment.service.PaymentService;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/payments")
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/ready")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse readyPayment(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @RequestBody PaymentReadyRequestDto paymentReadyRequestDto
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        PaymentReadyResponseDto paymentReadyResponseDto = paymentService.readyPayment(userId, paymentReadyRequestDto);
        return SuccessResponse.success("결제가 성공적으로 처리되었습니다.", paymentReadyResponseDto);
    }

    @PostMapping("/confirm")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse confirmPayment(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @RequestBody PaymentConfirmRequestDto paymentConfirmRequestDto
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        AddCreditResponseDto addCreditResponseDto = paymentService.confirmPayment(userId, paymentConfirmRequestDto);
        return SuccessResponse.success("결제가 성공적으로 처리되었습니다.", addCreditResponseDto);
    }

    @PostMapping("/promotions")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse applyPromotionCode(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @RequestBody PromotionCodeRequestDto promotionCodeRequestDto
    ) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        AddCreditResponseDto addCreditResponseDto = paymentService.applyPromotionCode(userId, promotionCodeRequestDto);
        return SuccessResponse.success("프로모션 크레딧 추가 완료! 마이페이지에서 확인해주세요!.", addCreditResponseDto);
    }

}
