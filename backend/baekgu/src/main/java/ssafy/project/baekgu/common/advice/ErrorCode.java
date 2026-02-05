package ssafy.project.baekgu.common.advice;

import lombok.AllArgsConstructor;
import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
@AllArgsConstructor
public enum ErrorCode {

    /* ============================================================
     * COMMON (400 / 404 / 409 등)
     * 공통적인 오류 — 어떤 도메인에도 속하지 않는 기본 에러
     * ============================================================ */

    /**
     * 요청 형식이 잘못되었을 때 (잘못된 JSON, 누락된 필드 등)
     */
    BAD_REQUEST(HttpStatus.BAD_REQUEST, "BAD_REQUEST"),

    /**
     * 파라미터가 형식에 맞지 않거나 잘못된 값일 때
     */
    INVALID_PARAMETER(HttpStatus.BAD_REQUEST, "INVALID_PARAMETER"),

    /**
     * 필수 파라미터가 누락된 경우 (NotNull, NotBlank 위반 등)
     */
    MISSING_PARAMETER(HttpStatus.BAD_REQUEST, "MISSING_PARAMETER"),

    /**
     * 숫자여야 하는데 문자열이 들어온 경우 등 타입 불일치
     */
    TYPE_MISMATCH(HttpStatus.BAD_REQUEST, "TYPE_MISMATCH"),

    /**
     * 특정 리소스를 찾을 수 없을 때 사용 (세분화된 NotFound가 없을 경우, DB 조회했는데 해당 데이터가 없는 경우)
     */
    NOT_FOUND(HttpStatus.NOT_FOUND, "NOT_FOUND"),

    /**
     * 중복된 리소스 생성 시 (이메일 중복, 닉네임 중복 등 도메인별 항목 없으면 사용)
     */
    DUPLICATE_RESOURCE(HttpStatus.CONFLICT, "DUPLICATE_RESOURCE"),

    /* ============================================================
     * AUTH (401 / 403)
     * 인증/인가 관련 오류 — 로그인, 토큰, 권한 체크
     * ============================================================ */

    /**
     * 인증이 필요한 요청에서 JWT 또는 로그인 정보가 없을 때
     */
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED"),

    /**
     * 로그아웃한 유저가 로그인 할 경우 재 로그인 에러 코드 전송
     */
    LOGOUT_USER_ID(HttpStatus.UNAUTHORIZED, "LOGOUT_USER_ID"),

    /**
     * 토큰이 잘못되었거나 변조된 경우
     */
    INVALID_TOKEN(HttpStatus.UNAUTHORIZED, "INVALID_TOKEN"),

    /**
     * 토큰이 비어있을 경우
     */
    EMPTY_TOKEN(HttpStatus.UNAUTHORIZED, "EMPTY_TOKEN"),

    /**
     * 토큰이 만료된 경우  (프론트는 재발급 요청하도록 유도)
     */
    EXPIRED_TOKEN(HttpStatus.UNAUTHORIZED, "EXPIRED_TOKEN"),

    /**
     * 지원하지 않는 토큰 타입
     */
    UNSUPPORTED_TOKEN(HttpStatus.UNAUTHORIZED, "UNSUPPORTED_TOKEN"),

    /**
     * 권한이 부족한 경우
     */
    FORBIDDEN(HttpStatus.FORBIDDEN, "FORBIDDEN"),

    /**
     * 접근 권한 없음 — 주로 ROLE 부족
     */
    ACCESS_DENIED(HttpStatus.FORBIDDEN, "ACCESS_DENIED"),

    /* ============================================================
     * USER (회원)
     * 회원 가입/조회/수정/중복 체크 등
     * ============================================================ */

    /**
     * 유저 ID로 조회했을 때 해당 유저가 존재하지 않을 때
     */
    USER_NOT_FOUND(HttpStatus.BAD_REQUEST, "USER_NOT_FOUND"),

    /**
     * 이미 존재하는 이메일로 회원가입을 할 경우
     */
    ALREADY_EXISTS_EMAIL(HttpStatus.BAD_REQUEST, "ALREADY_EXISTS_EMAIL"),

    /**
     * 이미 존재하는 이메일로 회원가입을 할 경우
     */
    ALREADY_EXISTS_NICKNAME(HttpStatus.BAD_REQUEST, "ALREADY_EXISTS_NICKNAME"),

    /**
     * 로그인 시 잘못된 이메일/비번 입력
     */
    INVALID_LOGIN_CREDENTIALS(HttpStatus.UNAUTHORIZED, "INVALID_LOGIN_CREDENTIALS"),

    /**
     * 프로필 이미지가 없는 경우 (수정·삭제 시 사용)
     */
    PROFILE_IMAGE_NOT_FOUND(HttpStatus.BAD_REQUEST, "PROFILE_IMAGE_NOT_FOUND"),

    /**
     * 회원 검색 내용 길이가 설정값 이상일 경우 발생
     */
    SEARCH_CONTENT_LENGTH_OVER(HttpStatus.BAD_REQUEST, "SEARCH_CONTENT_LENGTH_OVER"),

    /**
     * 회원 검색을 빈값으로 검색할 경우 발생
     */
    SEARCH_EMPTY_CONTENT(HttpStatus.BAD_REQUEST, "SEARCH_EMPTY_CONTENT"),


    /**
     * 알림 ID 또는 사용자 알림이 존재하지 않을 때
     */
    ALARM_NOT_FOUND(HttpStatus.BAD_REQUEST, "ALARM_NOT_FOUND"),

    /* ============================================================
     * DATABASE / EXTERNAL
     * ============================================================ */

    /**
     * DB 예기치 않은 오류 (FK, Unique, Deadlock 등)
     */
    DATABASE_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "DATABASE_ERROR"),

    /**
     * 외부 API 문제 (HTTP 통신 실패, Spotify/Youtube 연동 실패 등)
     */
    EXTERNAL_API_ERROR(HttpStatus.BAD_GATEWAY, "EXTERNAL_API_ERROR"),

    /**
     * 외부 API 타임아웃
     */
    TIMEOUT_ERROR(HttpStatus.GATEWAY_TIMEOUT, "TIMEOUT_ERROR"),

    /* ============================================================
     * FILE / IMAGE
     * ============================================================ */

    /**
     * 빈 파일을 보낼 경우 발생하는 에러
     */
    EMPTY_FILE(HttpStatus.BAD_REQUEST, "FILE_IS_EMPTY"),

    /**
     * 파일 사이즈가 10MB 이상일 경우 발생하는 에러
     */
    OVERSIZE_FILE(HttpStatus.BAD_REQUEST, "FILE_SIZE_ERROR-[OVERSIZE]"),

    /**
     * 파일 타입이 허용되지 않을 경우 발생하는 에러
     */
    INVALID_FILE_TYPE(HttpStatus.BAD_REQUEST, "FILE_TYPE_INVALID"),

    /**
     * 파일 확장자가 허용되지 않는 확장자일 경우 발생하는 에러
     */
    INVALID_FILE_EXTENSION(HttpStatus.BAD_REQUEST, "FILE_EXTENSION_INVALID"),

    /**
     * 파일 업로드가 실패할 경우 발생하는 에러
     */
    FAILED_FILE_UPLOAD(HttpStatus.INTERNAL_SERVER_ERROR, "FAILED_FILE_UPLOAD"),

    /**
     * 파일 확장자를 찾을 수 없는경우 발생하는 에러
     */
    NOT_FOUND_FILE_EXTENSION(HttpStatus.BAD_REQUEST, "NOT_FOUND_FILE_EXTENSION"),

    /* ============================================================
     * JOB & BOOKMARK (채용 및 북마크)
     * ============================================================ */

    /**
     * 채용 공고를 찾을 수 없을 때
     */
    JOB_POSTING_NOT_FOUND(HttpStatus.NOT_FOUND, "JOB_POSTING_NOT_FOUND"),

    /**
     * 북마크 폴더를 찾을 수 없을 때
     */
    FOLDER_NOT_FOUND(HttpStatus.NOT_FOUND, "FOLDER_NOT_FOUND"),

    /**
     * 이미 북마크에 등록된 공고일 때
     */
    ALREADY_BOOKMARKED(HttpStatus.CONFLICT, "ALREADY_BOOKMARKED"),


    /* ============================================================
     * COVER LETTER & AI ANALYSIS (자소서 및 AI 분석)
     * ============================================================ */

    /**
     * 자기소개서를 찾을 수 없을 때
     */
    COVER_LETTER_NOT_FOUND(HttpStatus.NOT_FOUND, "COVER_LETTER_NOT_FOUND"),

    /**
     * 자소서 문항을 찾을 수 없을 때
     */
    QUESTION_NOT_FOUND(HttpStatus.NOT_FOUND, "QUESTION_NOT_FOUND"),

    /**
     * 해당 문항의 버전을 찾을 수 없을 때
     */
    VERSION_NOT_FOUND(HttpStatus.NOT_FOUND, "VERSION_NOT_FOUND"),

    /**
     * 자소서 접근 권한 없음
     */
    COVER_LETTER_FORBIDDEN(HttpStatus.FORBIDDEN, "COVER_LETTER_FORBIDDEN"),

    /**
     * 버전이 해당 질문에 속하지 않을 때
     */
    VERSION_MISMATCH(HttpStatus.BAD_REQUEST, "VERSION_MISMATCH"),

    /**
     * 질문이 해당 자소서에 속하지 않을 때
     */
    QUESTION_MISMATCH(HttpStatus.BAD_REQUEST, "QUESTION_MISMATCH"),

    /**
     * AI 분석 리포트를 찾을 수 없을 때
     */
    ANALYSIS_NOT_FOUND(HttpStatus.NOT_FOUND, "ANALYSIS_NOT_FOUND"),

    /**
     * 자소서 글자 수가 제한을 초과했을 때 (ERD의 max_chars 기준)
     */
    CHARACTER_LIMIT_EXCEEDED(HttpStatus.BAD_REQUEST, "CHARACTER_LIMIT_EXCEEDED"),

    /**
     * 연동된 깃허브 레포지토리를 찾을 수 없을 때
     */
    GITHUB_REPO_NOT_FOUND(HttpStatus.NOT_FOUND, "GITHUB_REPO_NOT_FOUND"),

    /**
     * 연동된 깃허브 레포지토리를 찾을 수 없을 때
     */
    IS_NOT_GITHUB_USER(HttpStatus.NOT_FOUND, "IS_NOT_GITHUB_USER"),

    /**
     * AI 생성 실패
     */
    AI_GENERATION_FAILED(HttpStatus.INTERNAL_SERVER_ERROR, "AI_GENERATION_FAILED"),



    /* ============================================================
     * CHAT (채팅)
     * ============================================================ */

    /**
     * 채팅방이 존재하지 않을 때
     */
    CHAT_ROOM_NOT_FOUND(HttpStatus.NOT_FOUND, "CHAT_ROOM_NOT_FOUND"),

    /**
     * 해당 채팅방의 멤버가 아닐 때 (접근 권한)
     */
    NOT_CHAT_MEMBER(HttpStatus.FORBIDDEN, "NOT_CHAT_MEMBER"),


    /* ============================================================
     * PAYMENT & CREDIT (결제 및 크레딧)
     * ============================================================ */

    /**
     * 보유 크레딧이 부족하여 서비스를 이용할 수 없을 때 (AI 분석 등)
     */
    PAYMENT_ACCEPTED_ERROR(HttpStatus.PAYMENT_REQUIRED, "PAYMENT_ACCEPTED_ERROR"),

    ALREADY_USED_PROMOTION(HttpStatus.BAD_REQUEST, "이미 사용된 프로모션 코드입니다."),

    INVALID_PROMOTION_CODE(HttpStatus.NOT_FOUND, "유효하지 않은 프로모션 코드입니다."),

    /**
     * 보유 크레딧이 부족하여 서비스를 이용할 수 없을 때 (AI 분석 등)
     */
    INSUFFICIENT_CREDITS(HttpStatus.PAYMENT_REQUIRED, "INSUFFICIENT_CREDITS"),

    /**
     * 결제 내역을 찾을 수 없을 때
     */
    PAYMENT_NOT_FOUND(HttpStatus.NOT_FOUND, "PAYMENT_NOT_FOUND"),

    /**
     * 가상계좌 정보를 찾을 수 없을 때
     */
    VIRTUAL_ACCOUNT_NOT_FOUND(HttpStatus.NOT_FOUND, "VIRTUAL_ACCOUNT_NOT_FOUND"),

    /**
     * 이미 크레딧 레코드가 존재하는 유저일 때 (1:1 관계 위반 방지)
     */
    CREDIT_RECORD_ALREADY_EXISTS(HttpStatus.CONFLICT, "CREDIT_RECORD_ALREADY_EXISTS"),

    /**
     * 처리되지 않은 모든 서버 내부 오류
     */

    /* ============================================================
     * SERVER
     * ============================================================ */

    INTERNAL_SERVER_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_SERVER_ERROR");

    private final HttpStatus httpStatusCode;
    private final String errorCode;
}
