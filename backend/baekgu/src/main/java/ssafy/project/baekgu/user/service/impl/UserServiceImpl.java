package ssafy.project.baekgu.user.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.user.dto.request.CheckDuplicateNicknameRequestDto;
import ssafy.project.baekgu.user.dto.request.SignupRequestDto;
import ssafy.project.baekgu.user.dto.response.CheckDuplicateNicknameResponseDto;
import ssafy.project.baekgu.user.dto.response.SignupResponseDto;
import ssafy.project.baekgu.user.entity.SocialAccount;
import ssafy.project.baekgu.user.entity.User;
import ssafy.project.baekgu.user.entity.UserRole;
import ssafy.project.baekgu.user.repository.SocialAccountRepository;
import ssafy.project.baekgu.user.repository.UserRepository;
import ssafy.project.baekgu.user.service.UserService;

@Service
@Transactional
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final PasswordEncoder passwordEncoder;
    private final UserRepository userRepository;
    private final SocialAccountRepository socialAccountRepository;

    @Override
    public SignupResponseDto signup(SignupRequestDto signupRequestDto) {

        String encodedPassword = passwordEncoder.encode(signupRequestDto.getPassword());

        User.UserBuilder userBuilder = User.builder()
                .email(signupRequestDto.getEmail())
                .password(encodedPassword)
                .nickname(signupRequestDto.getNickname())
                .userRole(UserRole.USER); // 기본 유저 권한  USER

        User user = userBuilder.build();
        userRepository.save(user);

        return SignupResponseDto.from(user);

    }

    @Override
    @Transactional(readOnly = true)
    public CheckDuplicateNicknameResponseDto isAvailableNickname(CheckDuplicateNicknameRequestDto checkDuplicateNicknameRequestDto) {
        boolean result = userRepository.existsByNickname(checkDuplicateNicknameRequestDto.getNickname());
        CheckDuplicateNicknameResponseDto responseDto = null;

        if (result) {
            responseDto = new CheckDuplicateNicknameResponseDto(false);
        } else {
            responseDto = new CheckDuplicateNicknameResponseDto(true);
        }

        return responseDto;
    }


}
