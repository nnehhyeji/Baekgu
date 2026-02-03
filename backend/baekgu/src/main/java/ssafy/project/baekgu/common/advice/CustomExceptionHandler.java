package ssafy.project.baekgu.common.advice;

import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.util.Objects;

@Slf4j
@RestControllerAdvice
public class CustomExceptionHandler {

    @ExceptionHandler(CustomException.class)
    public ResponseEntity<ErrorResponse> handleCustomException(Exception e) {
        // 1. MDC에서 슬랙용으로 모았던 데이터들 추출
        String uri = MDC.get("request_uri");
        String ip = MDC.get("user_ip");
        String nickname = MDC.get("user_nickname");
        String email = MDC.get("user_email");

        // 2. [핵심] ELK 수집을 위해 구조화된 형태로 로그 출력
        // 이렇게 찍어야 Logstash의 GROK 필터나 JSON 파서가 데이터를 잘 쪼갤 수 있습니다.
        log.error("[UNEXPECTED ERROR] URI: [{}], IP: [{}], User: [{}({})], Message: {}",
                uri, ip, nickname, email, e.getMessage(), e);

        ErrorCode code = ErrorCode.INTERNAL_SERVER_ERROR;
        return ResponseEntity.status(code.getHttpStatusCode())
                .body(new ErrorResponse(code.getErrorCode(), e.getLocalizedMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidationException(
        MethodArgumentNotValidException e) {

        boolean isMissingParams = false;

        for (FieldError fieldError : e.getBindingResult().getFieldErrors()) {
            String code = fieldError.getCode();
            if (code != null && code.equals("NotNull") || Objects.requireNonNull(code)
                .equals("NotBlank") || code.equals("NotEmpty")) {
                isMissingParams = true;
                break;
            }
        }

        String errorMessage = Objects.requireNonNull(
            e.getBindingResult().getFieldError().getDefaultMessage());

        ErrorCode code = null;
        if (isMissingParams) {
            code = ErrorCode.MISSING_PARAMETER;
        } else {
            code = ErrorCode.INVALID_PARAMETER;
        }

        return ResponseEntity
            .status(code.getHttpStatusCode())
            .body(new ErrorResponse(code.getErrorCode(), errorMessage));
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ErrorResponse> handleNoResourceFoundException(
        NoResourceFoundException e) {
        ErrorCode code = ErrorCode.NOT_FOUND;
        return ResponseEntity.status(code.getHttpStatusCode())
            .body(new ErrorResponse(code.getErrorCode(), "요청 URL을 찾을 수 없습니다."));
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleMethodArgumentTypeMismatchException(
        MethodArgumentTypeMismatchException e) {
        ErrorCode code = ErrorCode.BAD_REQUEST;
        return ResponseEntity.status(code.getHttpStatusCode())
            .body(new ErrorResponse(code.getErrorCode(), "잘못된 파라미터 타입입니다."));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleAllException(Exception e) {
        log.error("[UNEXPECTED ERROR]", e);

        ErrorCode code = ErrorCode.INTERNAL_SERVER_ERROR;
        return ResponseEntity.status(code.getHttpStatusCode())
            .body(new ErrorResponse(code.getErrorCode(), e.getLocalizedMessage()));
    }
}
