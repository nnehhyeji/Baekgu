package ssafy.project.baekgu.user.service;

import ssafy.project.baekgu.user.dto.request.CheckDuplicateNicknameRequestDto;
import ssafy.project.baekgu.user.dto.request.CheckEmailCodeRequestDto;
import ssafy.project.baekgu.user.dto.request.SendEmailCodeRequestDto;
import ssafy.project.baekgu.user.dto.request.SignupRequestDto;
import ssafy.project.baekgu.user.dto.response.CheckDuplicateNicknameResponseDto;
import ssafy.project.baekgu.user.dto.response.SignupResponseDto;

public interface UserService {

    SignupResponseDto signup(SignupRequestDto signupRequestDto);

    CheckDuplicateNicknameResponseDto isAvailableNickname(CheckDuplicateNicknameRequestDto checkDuplicateNicknameRequestDto);

    void sendToEmail(SendEmailCodeRequestDto sendEmailCodeRequestDto);

    void verifiedCode(CheckEmailCodeRequestDto checkEmailCodeRequestDto);

}
