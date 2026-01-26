package ssafy.project.baekgu.user.service;

import ssafy.project.baekgu.user.dto.request.*;
import ssafy.project.baekgu.user.dto.response.*;

public interface UserService {

    SignupResponseDto signup(SignupRequestDto signupRequestDto);

    CheckDuplicateNicknameResponseDto isAvailableNickname(CheckDuplicateNicknameRequestDto checkDuplicateNicknameRequestDto);

    CheckDuplicateEmailResponseDto isAvailableEmail(CheckDuplicateEmailRequestDto checkDuplicateEmailRequestDto);

    void sendToEmail(SendEmailCodeRequestDto sendEmailCodeRequestDto);

    void verifiedCode(CheckEmailCodeRequestDto checkEmailCodeRequestDto);

    void sendTempPasswordByEmail(TempPasswordRequestDto tempPasswordRequestDto);

    UserInfoResponseDto checkUserInfo(Long userId);

    MyPageResponseDto getMyPageInfo(Long userId);

    MyPageResponseDto updateMyPage(Long userId, MyPageUpdateRequestDto requestDto);

}
