package ssafy.project.baekgu.user.service;

import org.springframework.web.multipart.MultipartFile;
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

    UpdateMyPageResponseDto updateMyPage(Long userId, MyPageUpdateRequestDto requestDto);

    String updateProfileImage(Long userId, MultipartFile file);

    void deleteProfileImage(Long userId);

}
