package ssafy.project.baekgu.user.service;

import ssafy.project.baekgu.user.dto.request.*;
import ssafy.project.baekgu.user.dto.response.CheckDuplicateEmailResponseDto;
import ssafy.project.baekgu.user.dto.response.CheckDuplicateNicknameResponseDto;
import ssafy.project.baekgu.user.dto.response.SignupResponseDto;
import ssafy.project.baekgu.user.dto.response.UserInfoResponseDto;

public interface UserService {

    SignupResponseDto signup(SignupRequestDto signupRequestDto);

    CheckDuplicateNicknameResponseDto isAvailableNickname(CheckDuplicateNicknameRequestDto checkDuplicateNicknameRequestDto);

    CheckDuplicateEmailResponseDto isAvailableEmail(CheckDuplicateEmailRequestDto checkDuplicateEmailRequestDto);

    void sendToEmail(SendEmailCodeRequestDto sendEmailCodeRequestDto);

    void verifiedCode(CheckEmailCodeRequestDto checkEmailCodeRequestDto);

    void sendTempPasswordByEmail(TempPasswordRequestDto tempPasswordRequestDto);

    UserInfoResponseDto checkUserInfo(Long userId);

}
