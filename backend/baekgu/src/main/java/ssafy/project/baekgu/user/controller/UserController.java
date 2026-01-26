package ssafy.project.baekgu.user.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import ssafy.project.baekgu.auth.security.CustomUserDetails;
import ssafy.project.baekgu.common.advice.SuccessResponse;
import ssafy.project.baekgu.user.dto.request.*;
import ssafy.project.baekgu.user.dto.response.*;
import ssafy.project.baekgu.user.service.UserService;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/users/")
public class UserController {

    private final UserService userService;

    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public SuccessResponse signup(@RequestBody @Valid SignupRequestDto signupRequestDto) {
        SignupResponseDto signupResponseDto = userService.signup(signupRequestDto);
        return SuccessResponse.success("회원가입 성공", signupResponseDto);
    }

    @PostMapping("/validation/nickname")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse checkDuplicateNickname(
            @RequestBody @Valid CheckDuplicateNicknameRequestDto checkDuplicateNicknameRequestDto) {
        CheckDuplicateNicknameResponseDto checkDuplicateNicknameResponseDto = userService.isAvailableNickname(
                checkDuplicateNicknameRequestDto);
        if (checkDuplicateNicknameResponseDto.isAvailable()) {
            return SuccessResponse.success("사용가능한 닉네임입니다.", checkDuplicateNicknameResponseDto);
        } else {
            return SuccessResponse.success("이미 존재하는 닉네임입니다.", checkDuplicateNicknameResponseDto);
        }
    }

    @PostMapping("/check/emails")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse checkDuplicateEmail(
            @RequestBody @Valid CheckDuplicateEmailRequestDto checkDuplicateEmailRequestDto) {
        CheckDuplicateEmailResponseDto checkDuplicateEmailResponseDto = userService.isAvailableEmail(checkDuplicateEmailRequestDto);
        if (checkDuplicateEmailResponseDto.isAvailable()) {
            return SuccessResponse.success("사용가능한 이메일입니다.", checkDuplicateEmailResponseDto);
        } else {
            return SuccessResponse.success("이미 존재하는 이메일입니다.", checkDuplicateEmailResponseDto);
        }
    }

    @PostMapping("/email-verifications/request")
    @ResponseStatus(HttpStatus.CREATED)
    public SuccessResponse sendEmailCode(@RequestBody SendEmailCodeRequestDto sendEmailCodeRequestDto) {
        userService.sendToEmail(sendEmailCodeRequestDto);
        return SuccessResponse.success("인증번호가 발송되었습니다.", null);
    }

    @PostMapping("/email-verifications")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse verificationEmail(@RequestBody CheckEmailCodeRequestDto checkEmailCodeRequestDto) {
        userService.verifiedCode(checkEmailCodeRequestDto);
        return SuccessResponse.success("이메일 인증에 성공했습니다.", null);
    }

    @PostMapping("/temp/password")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse sendTempPassword(@RequestBody TempPasswordRequestDto tempPasswordRequestDto) {
        userService.sendTempPasswordByEmail(tempPasswordRequestDto);
        return SuccessResponse.success("임시 비밀번호가 발급되었습니다.", null);
    }

    @GetMapping("/info")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse userInfo(@AuthenticationPrincipal CustomUserDetails customUserDetails) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        UserInfoResponseDto userInfoResponseDto = userService.checkUserInfo(userId);
        return SuccessResponse.success("유저 확인에 성공했습니다.", userInfoResponseDto);
    }

    @GetMapping("/mypage")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse getMyPage(@AuthenticationPrincipal CustomUserDetails customUserDetails) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        MyPageResponseDto myPageResponseDto = userService.getMyPageInfo(userId);
        return SuccessResponse.success("유저 정보 조회에 성공했습니다.", myPageResponseDto);
    }

    @PatchMapping("/me")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse updateMyPage(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @RequestBody MyPageUpdateRequestDto requestDto) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        MyPageResponseDto myPageResponseDto = userService.updateMyPage(userId, requestDto);
        return SuccessResponse.success("마이페이지 수정에 성공했습니다.", myPageResponseDto);
    }

    @PutMapping("/profile-image")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse updateProfileImage(
            @AuthenticationPrincipal CustomUserDetails customUserDetails,
            @RequestPart("profile-image")MultipartFile profileImage) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        String profileImageUrl = userService.updateProfileImage(userId, profileImage);
        return SuccessResponse.success("프로필 이미지 수정에 성공했습니다.", profileImageUrl);
    }

    @DeleteMapping("/profile-image")
    @ResponseStatus(HttpStatus.OK)
    public SuccessResponse deleteProfileImage(
            @AuthenticationPrincipal CustomUserDetails customUserDetails) {
        Long userId = (customUserDetails != null) ? customUserDetails.getUserId() : null;
        userService.deleteProfileImage(userId);
        return SuccessResponse.success("프로필 이미지 삭제에 성공했습니다.", null);
    }

}
