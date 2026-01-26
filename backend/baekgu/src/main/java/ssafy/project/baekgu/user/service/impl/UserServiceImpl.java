package ssafy.project.baekgu.user.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ssafy.project.baekgu.common.advice.CustomException;
import ssafy.project.baekgu.common.advice.ErrorCode;
import ssafy.project.baekgu.user.dto.request.SignupRequestDto;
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

        if (user.getProviderType()) {
            return SignupResponseDto.from(user, null);
        } else {
            SocialAccount socialAccount = socialAccountRepository.findByUserId(user)
                    .orElseThrow(() -> new CustomException("존재하는 깃허브 계정이 없습니다.", ErrorCode.GITHUB_REPO_NOT_FOUND));
            return SignupResponseDto.from(user, socialAccount.getGithubUrl());
        }

    }


}
